"""Admin user-management endpoints (spec §19)."""

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import DatabaseError, transaction
from django.db.models import Q
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import mixins, viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission
from rest_framework.response import Response

from common.permissions import IsAdminRole
from common.role_policy import ADMIN_PERMISSIONS, PRIVILEGED_PERMISSIONS, can_assign, can_edit_role, can_remove, require_can_manage_membership, is_last_active_admin, is_privileged, lock_active_admins, sync_membership

from .membership import active_assignments
from .models import RoleMetadata

from .serializers import AdminUserSerializer, AdminUserCreateSerializer

User = get_user_model()

MANAGED_ROLES = {"Super Admin", "Admin", "Editor", "Reviewer", "Source Manager", "Support"}
PRIVILEGED_ROLES = {"Super Admin", "Admin"}


def _audit(actor, action, target_id, metadata=None):
    from audit.models import AuditLog

    AuditLog.objects.create(
        actor=actor,
        action=action,
        target_type="user",
        target_id=str(target_id),
        metadata=metadata or {},
    )


def _is_super_admin(user) -> bool:
    return bool(user and user.is_superuser)


def _is_privileged_group(group) -> bool:
    metadata = getattr(group, "gitira_role_metadata", None)
    return bool(
        (metadata is not None and metadata.protected)
        or group.permissions.filter(codename__in=sorted(PRIVILEGED_PERMISSIONS)).exists()
    )


def _assignable_payload(actor, target):
    current_ids = set(target.groups.values_list("pk", flat=True)) if target is not None else set()
    items = []
    for group in Group.objects.order_by("name"):
        metadata = getattr(group, "gitira_role_metadata", None)
        privileged_group = _is_privileged_group(group)
        can_grant = can_assign(actor) and (
            actor.is_superuser
            or (not privileged_group and (target is None or not is_privileged(target)))
        )
        can_revoke = (
            can_remove(actor)
            and group.pk in current_ids
            and (actor.is_superuser or (not privileged_group and not is_privileged(target)))
            and not (target is not None and is_last_active_admin(target))
        )
        if target is None:
            assignment = None
        else:
            assignment = active_assignments(target, organization=None).filter(role=group).first()
        items.append(
            {
                "id": group.pk,
                "name": group.name,
                "system": metadata is None,
                "protected": metadata is None or metadata.protected,
                "editable": can_edit_role(actor, group, metadata),
                "can_grant": can_grant,
                "can_revoke": can_revoke,
                "assignment_id": assignment.pk if assignment else None,
            }
        )
    return {
        "roles": items,
        "current_roles": sorted(target.groups.values_list("name", flat=True)) if target is not None else [],
        "can_manage": can_assign(actor),
    }


def _guard_target(actor, target, operation: str = "update"):
    if target.pk == actor.pk:
        raise PermissionDenied("You cannot modify your own account here.")
    if not actor.is_superuser and is_privileged(target):
        raise PermissionDenied("Only a Super Admin can modify privileged accounts.")
    if operation in {"deactivate", "roles"} and is_last_active_admin(target):
        raise Conflict("The last active administrator cannot be deactivated or have administrative roles removed.")


class RoleAssignmentPermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        if view.action == "role_assignment":
            operation = request.data.get("operation")
            if operation == "assign":
                return can_assign(user)
            if operation == "revoke":
                return can_remove(user)
            return False
        if view.action in {"assignable_roles", "assignable_roles_for_create"}:
            return IsAdminRole().has_permission(request, view) or can_assign(user) or can_remove(user)
        return True


class AdminUserViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = User.objects.all().prefetch_related("groups").order_by("id")
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {"is_active": ["exact"], "groups__name": ["exact"]}
    search_fields = ["username", "email", "first_name", "last_name"]
    ordering_fields = ["id", "username", "date_joined", "last_login"]

    def get_serializer_class(self):
        return AdminUserCreateSerializer if self.action == "create" else AdminUserSerializer

    def get_permissions(self):
        if self.action in {"assignable_roles", "assignable_roles_for_create", "role_assignment"}:
            return [RoleAssignmentPermission()]
        return [IsAdminRole()]

    def perform_create(self, serializer):
        user = serializer.save()
        for group in user.groups.all():
            sync_membership(user, group, "assign", self.request.user, reason="user creation")
        _audit(self.request.user, "admin:user_created", user.pk, {"username": user.username})

    def perform_update(self, serializer):
        _guard_target(self.request.user, serializer.instance, operation="update")
        if serializer.validated_data.get("is_active") is False and is_last_active_admin(serializer.instance):
            raise Conflict("The last active administrator cannot be deactivated.")
        with transaction.atomic():
            locked = lock_active_admins([serializer.instance.pk]).get(serializer.instance.pk)
            if locked is None:
                raise NotFound()
            _guard_target(self.request.user, locked, operation="update")
            if serializer.validated_data.get("is_active") is False and is_last_active_admin(locked):
                raise Conflict("The last active administrator cannot be deactivated.")
            serializer.instance = locked
            user = serializer.save()
        _audit(self.request.user, "admin:user_updated", user.pk, {"fields": list(serializer.validated_data)})

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["admin"])
    @action(detail=False, methods=["post"], url_path="bulk-status")
    def bulk_status(self, request):
        ids = request.data.get("ids")
        action_name = request.data.get("action")
        preview = request.data.get("preview")
        if not isinstance(ids, list) or not 1 <= len(ids) <= 100 or any(type(value) is not int or value <= 0 for value in ids) or len(ids) != len(set(ids)):
            raise ValidationError({"ids": "Provide 1 to 100 distinct positive integer IDs."})
        if action_name not in ("activate", "deactivate") or type(preview) is not bool:
            raise ValidationError({"detail": "A valid action and boolean preview are required."})
        results = []
        for user_id in ids:
            try:
                with transaction.atomic():
                    target = User.objects.select_for_update().filter(pk=user_id).first()
                    if target is None:
                        results.append({"id": user_id, "status": "not_found"})
                        continue
                    locked = lock_active_admins([target.pk]).get(target.pk)
                    if locked is None:
                        results.append({"id": user_id, "status": "not_found"})
                        continue
                    try:
                        _guard_target(self.request.user, locked, operation="deactivate")
                    except PermissionDenied:
                        results.append({"id": user_id, "status": "forbidden"})
                        continue
                    if action_name == "deactivate" and is_last_active_admin(locked):
                        results.append({"id": user_id, "status": "conflict"})
                        continue
                    desired = action_name == "activate"
                    if locked.is_active == desired:
                        results.append({"id": user_id, "status": "unchanged"})
                        continue
                    if not preview:
                        locked.is_active = desired
                        locked.save(update_fields=["is_active"])
                        _audit(request.user, "admin:user_activated" if desired else "admin:user_deactivated", locked.pk)
                    results.append({"id": user_id, "status": "eligible" if preview else "updated"})
            except DatabaseError:
                results.append({"id": user_id, "status": "error"})
        return Response({"preview": preview, "results": results})

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        user = self.get_object()
        with transaction.atomic():
            locked = lock_active_admins([user.pk]).get(user.pk)
            if locked is None:
                raise NotFound()
            _guard_target(self.request.user, locked, operation="activate")
            locked.is_active = True
            locked.save(update_fields=["is_active"])
            _audit(request.user, "admin:user_activated", locked.pk)
        return Response(AdminUserSerializer(locked).data)

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        with transaction.atomic():
            locked = lock_active_admins([user.pk]).get(user.pk)
            if locked is None:
                raise NotFound()
            _guard_target(self.request.user, locked, operation="deactivate")
            if is_last_active_admin(locked):
                raise Conflict("The last active administrator cannot be deactivated.")
            locked.is_active = False
            locked.save(update_fields=["is_active"])
            _audit(request.user, "admin:user_deactivated", locked.pk)
        return Response(AdminUserSerializer(locked).data)

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["get"], url_path="assignable-roles")
    def assignable_roles(self, request, pk=None):
        return Response(_assignable_payload(request.user, self.get_object()))

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=False, methods=["get"], url_path="assignable-roles")
    def assignable_roles_for_create(self, request):
        return Response(_assignable_payload(request.user, None))

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"], url_path="role-assignments")
    def role_assignment(self, request, pk=None):
        if set(request.data) != {"role_id", "operation"} or type(request.data.get("role_id")) is not int or request.data.get("operation") not in {"assign", "revoke"}:
            raise ValidationError({"role_id": "Provide a role ID and assign/revoke operation."})
        try:
            target_pk = int(pk)
        except (TypeError, ValueError):
            raise NotFound()
        with transaction.atomic():
            target = lock_active_admins([target_pk]).get(target_pk)
            if target is None:
                raise NotFound()
            group = Group.objects.select_for_update().filter(pk=request.data["role_id"]).first()
            if group is None:
                raise ValidationError({"role_id": "Unknown role."})
            metadata = RoleMetadata.objects.select_for_update().filter(group=group).first()
            if request.data["operation"] == "assign" and not target.is_active:
                raise ValidationError("Inactive accounts cannot be assigned a role.")
            if request.data["operation"] == "revoke" and is_last_active_admin(target):
                raise Conflict("The last active administrator cannot be removed from a role.")
            require_can_manage_membership(request.user, group, metadata, target, request.data["operation"])
            if not request.user.is_superuser and metadata is not None and metadata.protected:
                raise PermissionDenied("This role is protected or outside your authority.")
            current = target.groups.filter(pk=group.pk).exists()
            if current == (request.data["operation"] == "assign"):
                raise ValidationError("Membership already has the requested state.")
            assignment = sync_membership(target, group, request.data["operation"], request.user, reason="admin role assignment")
            metadata.version += 1
            metadata.save(update_fields=["version", "updated_at"])
            _audit(
                request.user,
                f"admin:user_role_{request.data['operation']}",
                target.pk,
                {"role_id": group.pk, "assignment_id": assignment.pk if assignment else None},
            )
        return Response(
            {
                "operation": request.data["operation"],
                "assignment_id": assignment.pk if assignment else None,
                "role_id": group.pk,
                "version": metadata.version,
            }
        )

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"], url_path="roles", url_name="roles")
    def set_roles(self, request, pk=None):
        user = self.get_object()
        roles = request.data.get("roles")
        if not isinstance(roles, list) or any(not isinstance(role, str) for role in roles):
            raise ValidationError({"roles": "A list of role names is required."})
        requested = sorted(set(roles))
        groups = {group.name: group for group in Group.objects.filter(name__in=requested)}
        unknown = sorted(set(requested) - set(groups))
        if unknown:
            raise ValidationError({"roles": f"Unknown roles: {', '.join(unknown)}"})
        if not _is_super_admin(request.user) and any(_is_privileged_group(groups[name]) for name in requested):
            raise PermissionDenied("Only a Super Admin can grant privileged roles.")
        _guard_target(self.request.user, user, operation="roles")
        current = set(user.groups.values_list("name", flat=True))
        remove_names = sorted((current & MANAGED_ROLES) - set(requested))
        add_names = sorted(set(requested) - current)
        if remove_names and is_last_active_admin(user):
            raise Conflict("The last active administrator cannot lose all administrative roles.")
        with transaction.atomic():
            locked = lock_active_admins([user.pk]).get(user.pk)
            if locked is None:
                raise NotFound()
            _guard_target(self.request.user, locked, operation="roles")
            if not _is_super_admin(request.user) and is_privileged(locked):
                raise PermissionDenied("Only a Super Admin can modify privileged accounts.")
            if remove_names and is_last_active_admin(locked):
                raise Conflict("The last active administrator cannot lose all administrative roles.")
            for name in remove_names:
                sync_membership(locked, groups[name], "revoke", request.user, reason="admin role update")
            for name in add_names:
                sync_membership(locked, groups[name], "assign", request.user, reason="admin role update")
            locked.refresh_from_db()
        _audit(
            request.user,
            "admin:user_roles_set",
            user.pk,
            {
                "added": add_names,
                "removed": remove_names,
                "preserved": sorted(current - MANAGED_ROLES),
            },
        )
        return Response(AdminUserSerializer(locked).data)
