"""Admin user-management endpoints (spec §19)."""

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import DatabaseError, transaction
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import mixins, viewsets, filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from common.permissions import IsAdminRole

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
    return bool(user.is_superuser or user.groups.filter(name="Super Admin").exists())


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

    def perform_create(self, serializer):
        user = serializer.save()
        _audit(self.request.user, "admin:user_created", user.pk, {"username": user.username})

    def _guard_target(self, target):
        if target.pk == self.request.user.pk:
            raise PermissionDenied("You cannot modify your own account here.")
        if not _is_super_admin(self.request.user) and (
            target.is_superuser or target.groups.filter(name__in=PRIVILEGED_ROLES).exists()
        ):
            raise PermissionDenied("Only a Super Admin can modify privileged accounts.")

    def perform_update(self, serializer):
        self._guard_target(serializer.instance)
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
                    try:
                        self._guard_target(target)
                    except PermissionDenied:
                        results.append({"id": user_id, "status": "forbidden"})
                        continue
                    desired = action_name == "activate"
                    if target.is_active == desired:
                        results.append({"id": user_id, "status": "unchanged"})
                        continue
                    if not preview:
                        target.is_active = desired
                        target.save(update_fields=["is_active"])
                        _audit(request.user, "admin:user_activated" if desired else "admin:user_deactivated", target.pk)
                    results.append({"id": user_id, "status": "eligible" if preview else "updated"})
            except DatabaseError:
                results.append({"id": user_id, "status": "error"})
        return Response({"preview": preview, "results": results})

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"])
    def activate(self, request, pk=None):
        user = self.get_object()
        self._guard_target(user)
        user.is_active = True
        user.save(update_fields=["is_active"])
        _audit(request.user, "admin:user_activated", user.pk)
        return Response(AdminUserSerializer(user).data)

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        self._guard_target(user)
        user.is_active = False
        user.save(update_fields=["is_active"])
        _audit(request.user, "admin:user_deactivated", user.pk)
        return Response(AdminUserSerializer(user).data)

    @extend_schema(request=OpenApiTypes.OBJECT, responses=AdminUserSerializer, tags=["admin"])
    @action(detail=True, methods=["post"], url_path="roles", url_name="roles")
    def set_roles(self, request, pk=None):
        user = self.get_object()
        self._guard_target(user)
        roles = request.data.get("roles")
        if not isinstance(roles, list):
            raise ValidationError({"roles": "A list of role names is required."})
        unknown = sorted(set(roles) - MANAGED_ROLES)
        if unknown:
            raise ValidationError({"roles": f"Unknown roles: {', '.join(unknown)}"})
        if set(roles) & PRIVILEGED_ROLES and not _is_super_admin(request.user):
            raise PermissionDenied("Only a Super Admin can grant privileged roles.")
        groups = [Group.objects.get_or_create(name=name)[0] for name in roles]
        user.groups.set(groups)
        _audit(request.user, "admin:user_roles_set", user.pk, {"roles": sorted(roles)})
        return Response(AdminUserSerializer(user).data)
