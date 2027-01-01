from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import filters, mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response

from common.exceptions import Conflict
from common.permissions import ROLE_GROUPS
from common.role_policy import (
    can_edit_role,
    can_manage_membership,
    delegable_for,
    editable_group,
    require_can_edit_role,
    require_can_manage_membership,
)
from common.pagination import StandardPagination
from audit.models import AuditLog
from .authentication import VersionedJWTAuthentication
from .membership import sync_membership
from .models import RoleMetadata


DELEGABLE = {"gitira_list_roles", "gitira_view_role", "gitira_view_role_members"}
MANAGEMENT = {"gitira_create_role", "gitira_update_role", "gitira_delete_role", "gitira_duplicate_role", "gitira_assign_role", "gitira_remove_role", "gitira_view_role_catalog", "gitira_manage_role_permissions", "gitira_view_role_permissions"}


def delegable_for(user):
    return DELEGABLE | MANAGEMENT if user.is_superuser else {code for code in DELEGABLE if user.has_perm(f"auth.{code}")}


def stamp(metadata, user):
    metadata.updated_at = timezone.now()
    metadata.updated_by = user
    metadata.save(update_fields=["version", "updated_at", "updated_by"])


def search_users(queryset, request):
    if set(request.data) - {"search"} or not isinstance(request.data.get("search", ""), str):
        raise ValidationError("Provide a valid search string.")
    search = request.data.get("search", "").strip()
    if len(search) > 100 or any(ord(character) < 32 for character in search):
        raise ValidationError("Search must contain at most 100 printable characters.")
    if search:
        queryset = queryset.filter(Q(username__icontains=search) | Q(first_name__icontains=search) | Q(last_name__icontains=search))
    return queryset.order_by("id").values("id", "username", "first_name", "last_name", "is_active")


def editable_group(user, group, metadata):
    if not metadata or metadata.protected or group.name in {name for names in ROLE_GROUPS.values() for name in names}:
        return False
    if user.groups.filter(pk=group.pk).exists():
        return False
    if not user.is_superuser:
        allowed = {f"auth.{code}" for code in delegable_for(user)}
        existing = {f"{permission.content_type.app_label}.{permission.codename}" for permission in group.permissions.select_related("content_type")}
        if not existing <= allowed or group.user_set.filter(is_superuser=True).exists() or group.user_set.filter(is_staff=True).exists() or group.user_set.filter(groups__name__in=("Admin", "Super Admin")).exists():
            return False
        actor_permissions = user.get_all_permissions()
        for member in group.user_set.all().prefetch_related("groups__permissions__content_type", "user_permissions__content_type"):
            if not member.get_all_permissions() <= actor_permissions:
                return False
    return True


class RoleEndpointPermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        if view.action == "effective":
            return True
        required = {"list": "gitira_list_roles", "retrieve": "gitira_view_role", "members": "gitira_view_role_members", "create": "gitira_create_role", "partial_update": "gitira_update_role", "destroy": "gitira_delete_role", "duplicate": "gitira_duplicate_role", "permission_catalog": "gitira_view_role_catalog"}
        if view.action == "membership":
            if not user_has_role(user, "admin"):
                return False
            required["membership"] = "gitira_assign_role" if request.data.get("operation") == "assign" else "gitira_remove_role"
        if view.action == "eligible_members":
            return user_has_role(user, "admin") and user.has_perm("auth.gitira_assign_role")
        if view.action == "members_search":
            required["members_search"] = "gitira_view_role_members"
        if view.action == "capabilities":
            required["capabilities"] = "gitira_view_role"
        if view.action == "permissions":
            required["permissions"] = "gitira_view_role_permissions" if request.method == "GET" else "gitira_manage_role_permissions"
        if view.action in required:
            return user.has_perm(f"auth.{required[view.action]}")
        return False


class RoleReadSerializer(serializers.ModelSerializer):
    member_count = serializers.IntegerField(read_only=True)
    effective_roles = serializers.SerializerMethodField()
    system = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = ("id", "name", "display_name", "member_count", "system", "effective_roles", "version", "description", "created_at", "updated_at", "created_by_id", "updated_by_id")

    version = serializers.SerializerMethodField()
    description = serializers.CharField(source="gitira_role_metadata.description", read_only=True, allow_null=True)
    display_name = serializers.CharField(source="gitira_role_metadata.display_name", read_only=True, allow_null=True, allow_blank=True)
    created_at = serializers.DateTimeField(source="gitira_role_metadata.created_at", read_only=True, allow_null=True)
    updated_at = serializers.DateTimeField(source="gitira_role_metadata.updated_at", read_only=True, allow_null=True)
    created_by_id = serializers.IntegerField(source="gitira_role_metadata.created_by_id", read_only=True, allow_null=True)
    updated_by_id = serializers.IntegerField(source="gitira_role_metadata.updated_by_id", read_only=True, allow_null=True)

    def get_version(self, group):
        metadata = getattr(group, "gitira_role_metadata", None)
        return metadata.version if metadata else None

    def get_effective_roles(self, group):
        return [key for key, names in ROLE_GROUPS.items() if group.name in names]

    def get_system(self, group):
        metadata = getattr(group, "gitira_role_metadata", None)
        return bool(metadata and metadata.protected) or group.name in {name for names in ROLE_GROUPS.values() for name in names}


class AdminRoleViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = Group.objects.select_related("gitira_role_metadata").annotate(member_count=Count("user", distinct=True)).order_by("name", "id")
    serializer_class = RoleReadSerializer
    permission_classes = [RoleEndpointPermission]
    authentication_classes = [VersionedJWTAuthentication, SessionAuthentication]
    pagination_class = StandardPagination
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "gitira_role_metadata__display_name"]

    @action(detail=False, methods=["get"])
    def effective(self, request):
        return Response({"permissions": sorted(code for code in DELEGABLE | MANAGEMENT if request.user.has_perm(f"auth.{code}"))})

    @action(detail=True, methods=["get"])
    def capabilities(self, request, pk=None):
        group = self.get_object()
        metadata = getattr(group, "gitira_role_metadata", None)
        editable = editable_group(request.user, group, metadata)
        can_manage_users = user_has_role(request.user, "admin")
        is_system = group.name in {name for names in ROLE_GROUPS.values() for name in names}
        protected = not metadata or metadata.protected or is_system
        has_members = group.member_count > 0
        allowed = {f"auth.{code}" for code in delegable_for(request.user)}
        can_copy_permissions = all(f"{item.content_type.app_label}.{item.codename}" in allowed for item in group.permissions.select_related("content_type"))
        can_duplicate = editable and can_copy_permissions and request.user.has_perm("auth.gitira_duplicate_role")
        can_delete = editable and not has_members and request.user.has_perm("auth.gitira_delete_role")
        return Response({
            "editable": editable,
            "update": editable and request.user.has_perm("auth.gitira_update_role"),
            "delete": can_delete,
            "duplicate": can_duplicate,
            "assign": editable and can_manage_users and request.user.has_perm("auth.gitira_assign_role"),
            "remove": editable and can_manage_users and request.user.has_perm("auth.gitira_remove_role"),
            "manage_permissions": editable and request.user.has_perm("auth.gitira_manage_role_permissions"),
            "can_create": request.user.has_perm("auth.gitira_create_role"),
            "can_view": True,
            "can_edit": editable and request.user.has_perm("auth.gitira_update_role"),
            "can_duplicate": can_duplicate,
            "can_delete": can_delete,
            "can_view_members": request.user.has_perm("auth.gitira_view_role_members"),
            "can_assign_members": editable and can_manage_users and request.user.has_perm("auth.gitira_assign_role"),
            "can_remove_members": editable and can_manage_users and request.user.has_perm("auth.gitira_remove_role"),
            "can_view_permissions": request.user.has_perm("auth.gitira_view_role_permissions"),
            "can_manage_permissions": editable and request.user.has_perm("auth.gitira_manage_role_permissions"),
            "is_system": is_system,
            "is_protected": protected,
            "restriction_reasons": (["protected_or_unmanaged"] if protected else ["outside_authority"] if not editable else []) + (["has_members"] if has_members else []) + (["permissions_not_delegable"] if not can_copy_permissions else []),
        })

    def create(self, request):
        if set(request.data) - {"name", "description", "display_name"} or not isinstance(request.data.get("name"), str) or not isinstance(request.data.get("description", ""), str) or len(request.data.get("description", "")) > 2000 or ("display_name" in request.data and (not isinstance(request.data.get("display_name"), str) or len(request.data.get("display_name", "")) > 200)):
            raise ValidationError("Provide a role name.")
        name = request.data["name"].strip()
        display_name = request.data.get("display_name", "").strip() if isinstance(request.data.get("display_name"), str) else ""
        if not name or len(name) > 150 or name.casefold() in {value.casefold() for names in ROLE_GROUPS.values() for value in names} or Group.objects.filter(name__iexact=name).exists():
            raise ValidationError("Invalid or duplicate role name.")
        with transaction.atomic():
            group = Group.objects.create(name=name)
            now = timezone.now()
            RoleMetadata.objects.create(group=group, description=request.data.get("description", ""), display_name=display_name, created_at=now, updated_at=now, created_by=request.user, updated_by=request.user)
            AuditLog.objects.create(actor=request.user, action="admin:role_created", target_type="role", target_id=str(group.pk))
        return Response({"id": group.pk, "name": group.name, "display_name": display_name, "version": 1}, status=201)

    def partial_update(self, request, pk=None):
        if set(request.data) - {"name", "description", "display_name", "version"} or not ({"name", "description", "display_name"} & set(request.data)) or type(request.data.get("version")) is not int or ("name" in request.data and not isinstance(request.data["name"], str)) or ("description" in request.data and (not isinstance(request.data["description"], str) or len(request.data["description"]) > 2000)) or ("display_name" in request.data and (not isinstance(request.data["display_name"], str) or len(request.data["display_name"]) > 200)):
            raise ValidationError("Provide a name or description and version.")
        name = request.data.get("name", "").strip() if "name" in request.data else None
        if name is not None and (not name or len(name) > 150):
            raise ValidationError("Invalid role name.")
        with transaction.atomic():
            group = Group.objects.select_for_update().get(pk=self.get_object().pk)
            metadata = RoleMetadata.objects.select_for_update().filter(group=group).first()
            if not editable_group(request.user, group, metadata):
                raise PermissionDenied("This role is protected or outside your authority.")
            if metadata.version != request.data["version"]:
                raise Conflict()
            if name is not None and (Group.objects.filter(name__iexact=name).exclude(pk=group.pk).exists() or name.casefold() in {value.casefold() for names in ROLE_GROUPS.values() for value in names}):
                raise ValidationError("Duplicate or reserved role name.")
            previous = group.name
            if name is not None:
                group.name = name
                group.save(update_fields=["name"])
            if "description" in request.data:
                metadata.description = request.data["description"]
                metadata.save(update_fields=["description"])
            if "display_name" in request.data:
                metadata.display_name = request.data["display_name"].strip()
                metadata.save(update_fields=["display_name"])
            metadata.version += 1
            stamp(metadata, request.user)
            AuditLog.objects.create(actor=request.user, action="admin:role_renamed", target_type="role", target_id=str(group.pk), metadata={"before": previous, "after": group.name, "description_changed": "description" in request.data, "display_name_changed": "display_name" in request.data})
        return Response({"id": group.pk, "name": group.name, "display_name": metadata.display_name, "version": metadata.version})

    @action(detail=True, methods=["post"], url_path="membership")
    def membership(self, request, pk=None):
        if set(request.data) != {"user_id", "operation", "version"} or type(request.data.get("user_id")) is not int or request.data.get("operation") not in ("assign", "revoke") or type(request.data.get("version")) is not int:
            raise ValidationError("Provide a user ID and valid operation.")
        with transaction.atomic():
            group = Group.objects.select_for_update().get(pk=self.get_object().pk)
            metadata = RoleMetadata.objects.select_for_update().filter(group=group).first()
            if not editable_group(request.user, group, metadata):
                raise PermissionDenied("This role is protected or outside your authority.")
            if metadata.version != request.data["version"]:
                raise Conflict()
            target = get_user_model().objects.select_for_update().filter(pk=request.data["user_id"]).first()
            if target is None:
                raise NotFound()
            if target.pk == request.user.pk or target.is_superuser or target.is_staff or target.groups.filter(name__in=("Admin", "Super Admin")).exists():
                raise PermissionDenied("This account cannot be modified.")
            if not request.user.is_superuser and not target.get_all_permissions() <= request.user.get_all_permissions():
                raise PermissionDenied("Target account exceeds your authority.")
            operation = request.data["operation"]
            if operation == "assign" and not target.is_active:
                raise ValidationError("Inactive accounts cannot be assigned a role.")
            exists = target.groups.filter(pk=group.pk).exists()
            if exists == (operation == "assign"):
                raise ValidationError("Membership already has the requested state.")
            if operation == "assign":
                target.groups.add(group)
            else:
                target.groups.remove(group)
            metadata.version += 1
            stamp(metadata, request.user)
            AuditLog.objects.create(actor=request.user, action=f"admin:role_{operation}", target_type="role", target_id=str(group.pk), metadata={"user_id": target.pk})
        return Response({"operation": operation, "version": metadata.version})

    @action(detail=True, methods=["post"])
    def duplicate(self, request, pk=None):
        if set(request.data) != {"name", "version"} or not isinstance(request.data.get("name"), str) or type(request.data.get("version")) is not int:
            raise ValidationError("Provide a name and version.")
        name = request.data["name"].strip()
        reserved = {value.casefold() for names in ROLE_GROUPS.values() for value in names}
        if not name or len(name) > 150 or name.casefold() in reserved or Group.objects.filter(name__iexact=name).exists():
            raise ValidationError("Invalid or duplicate role name.")
        with transaction.atomic():
            source = Group.objects.select_for_update().get(pk=self.get_object().pk)
            metadata = RoleMetadata.objects.select_for_update().filter(group=source).first()
            if not editable_group(request.user, source, metadata):
                raise PermissionDenied("This role is protected or outside your authority.")
            if metadata.version != request.data["version"]:
                raise Conflict()
            allowed = {f"auth.{code}" for code in delegable_for(request.user)}
            permissions = list(source.permissions.select_related("content_type"))
            if any(f"{permission.content_type.app_label}.{permission.codename}" not in allowed for permission in permissions):
                raise PermissionDenied("Source has permissions outside your delegation authority.")
            group = Group.objects.create(name=name)
            now = timezone.now()
            RoleMetadata.objects.create(group=group, description=metadata.description, display_name=metadata.display_name, created_at=now, updated_at=now, created_by=request.user, updated_by=request.user)
            group.permissions.add(*permissions)
            AuditLog.objects.create(actor=request.user, action="admin:role_duplicated", target_type="role", target_id=str(group.pk), metadata={"source_role_id": source.pk})
        return Response({"id": group.pk, "name": group.name, "display_name": group.gitira_role_metadata.display_name if hasattr(group, "gitira_role_metadata") else metadata.display_name, "version": 1}, status=201)

    def destroy(self, request, pk=None):
        if set(request.data) != {"version"} or type(request.data.get("version")) is not int:
            raise ValidationError("Provide a version.")
        with transaction.atomic():
            group = Group.objects.select_for_update().get(pk=self.get_object().pk)
            metadata = RoleMetadata.objects.select_for_update().filter(group=group).first()
            if not editable_group(request.user, group, metadata):
                raise PermissionDenied("This role is protected or outside your authority.")
            if metadata.version != request.data["version"]:
                raise Conflict()
            if group.user_set.exists():
                raise ValidationError("A role with members cannot be deleted.")
            role_id = group.pk
            AuditLog.objects.create(actor=request.user, action="admin:role_deleted", target_type="role", target_id=str(role_id), metadata={"name": group.name})
            group.delete()
        return Response(status=204)

    @action(detail=False, methods=["get"], url_path="permission-catalog")
    def permission_catalog(self, request):
        permissions = Permission.objects.filter(content_type__app_label="auth", content_type__model="group", codename__in=DELEGABLE | MANAGEMENT).order_by("codename")
        allowed = delegable_for(request.user)
        return Response([{"id": item.pk, "codename": item.codename, "name": item.name, "resource": "roles", "action": item.codename.removeprefix("gitira_"), "delegable": item.codename in allowed} for item in permissions])

    @action(detail=True, methods=["get", "put"], url_path="permissions")
    def permissions(self, request, pk=None):
        if request.method == "GET":
            group = self.get_object()
            return Response({"version": RoleMetadata.objects.filter(group=group).values_list("version", flat=True).first(), "permissions": list(group.permissions.filter(content_type__app_label="auth", content_type__model="group", codename__in=DELEGABLE | MANAGEMENT).values_list("codename", flat=True))})
        if set(request.data) != {"version", "permissions"} or type(request.data.get("version")) is not int or not isinstance(request.data.get("permissions"), list):
            raise ValidationError("Provide a version and permission list.")
        codes = request.data["permissions"]
        allowed = delegable_for(request.user)
        if any(not isinstance(code, str) or code not in allowed for code in codes) or len(codes) != len(set(codes)):
            raise ValidationError("Invalid permissions.")
        with transaction.atomic():
            group = Group.objects.select_for_update().get(pk=self.get_object().pk)
            metadata = RoleMetadata.objects.select_for_update().filter(group=group).first()
            if not editable_group(request.user, group, metadata):
                raise PermissionDenied("This role is protected or outside your authority.")
            if metadata.version != request.data["version"]:
                raise Conflict()
            available = Permission.objects.filter(content_type__app_label="auth", content_type__model="group", codename__in=allowed)
            selected = list(available.filter(codename__in=codes))
            if len(selected) != len(codes):
                raise ValidationError("Permission catalog is incomplete.")
            previous = list(group.permissions.filter(pk__in=available).values_list("codename", flat=True))
            group.permissions.remove(*available)
            group.permissions.add(*selected)
            metadata.version += 1
            stamp(metadata, request.user)
            AuditLog.objects.create(actor=request.user, action="admin:role_permissions_changed", target_type="role", target_id=str(group.pk), metadata={"before": sorted(previous), "after": sorted(codes)})
        return Response({"version": metadata.version, "permissions": sorted(codes)})

    @action(detail=True, methods=["get"])
    def members(self, request, pk=None):
        group = self.get_object()
        users = group.user_set.order_by("id").values("id", "username", "first_name", "last_name", "is_active")
        page = self.paginate_queryset(users)
        return self.get_paginated_response(page)

    @action(detail=True, methods=["post"], url_path="members-search")
    def members_search(self, request, pk=None):
        users = search_users(self.get_object().user_set.all(), request)
        return self.get_paginated_response(self.paginate_queryset(users))

    @action(detail=True, methods=["post"], url_path="eligible-members")
    def eligible_members(self, request, pk=None):
        group = self.get_object()
        metadata = getattr(group, "gitira_role_metadata", None)
        if not editable_group(request.user, group, metadata):
            raise PermissionDenied("This role is protected or outside your authority.")
        users = get_user_model().objects.filter(is_active=True, is_superuser=False, is_staff=False).exclude(pk=request.user.pk).exclude(groups=group).exclude(groups__name__in=("Admin", "Super Admin"))
        if not request.user.is_superuser:
            users = users.exclude(user_permissions__isnull=False).exclude(groups__permissions__isnull=False)
        users = search_users(users.distinct(), request)
        return self.get_paginated_response(self.paginate_queryset(users))
