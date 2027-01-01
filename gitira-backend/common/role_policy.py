"""Central authorization policy for role and account administration.

The policy is a thin, explicit orchestration layer over ``permission_policy``.
It deliberately does not use role names as an authorization primitive: every
decision is based on a permission, an object, or a database constraint.  Role
names remain labels in the API and the UI, never a fallback authorization path.
"""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from rest_framework.exceptions import PermissionDenied

from . import permission_policy
from accounts.membership import active_assignments, grant_role, revoke_assignment

DELEGABLE = {
    "gitira_list_roles",
    "gitira_view_role",
    "gitira_view_role_members",
    "gitira_view_role_catalog",
    "gitira_view_role_permissions",
}
MANAGEMENT = {
    "gitira_create_role",
    "gitira_update_role",
    "gitira_delete_role",
    "gitira_duplicate_role",
    "gitira_assign_role",
    "gitira_remove_role",
    "gitira_manage_role_permissions",
}
ADMIN_PERMISSIONS = DELEGABLE | MANAGEMENT
PRIVILEGED_PERMISSIONS = MANAGEMENT


def delegable_for(user) -> set[str]:
    if user is None or not user.is_authenticated:
        return set()
    if user.is_superuser:
        return DELEGABLE | MANAGEMENT
    return {code for code in DELEGABLE if user.has_perm(f"auth.{code}")}


def editable_group(user, group, metadata, *, action: str = "update") -> bool:
    return can_edit_role(user, group, metadata, action=action)


def can(user, operation: str) -> bool:
    return permission_policy.evaluate(user, operation).allowed


def can_assign(user) -> bool:
    return can(user, "role.membership.assign")


def can_remove(user) -> bool:
    return can(user, "role.membership.revoke")


def is_privileged(user) -> bool:
    """True for superusers and accounts that hold role-management rights."""

    if user is None or not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    return user.groups.filter(permissions__codename__in=sorted(PRIVILEGED_PERMISSIONS)).exists()


def _admin_user_ids():
    User = get_user_model()
    return list(
        User.objects.filter(is_active=True)
        .filter(Q(is_superuser=True) | Q(groups__permissions__codename__in=sorted(ADMIN_PERMISSIONS)))
        .distinct()
        .values_list("id", flat=True)
    )


def active_admin_ids():
    User = get_user_model()
    return list(
        User.objects.filter(is_active=True)
        .filter(Q(is_superuser=True) | Q(groups__permissions__codename__in=sorted(ADMIN_PERMISSIONS)))
        .distinct()
        .values_list("id", flat=True)
    )


def lock_active_admins(extra_ids=()):
    User = get_user_model()
    ids = set(active_admin_ids())
    ids.update(int(value) for value in extra_ids if value)
    return {pk: User.objects.select_for_update().filter(pk=pk).first() for pk in ids if pk}


def is_last_active_admin(user) -> bool:
    if user is None or not user.is_active:
        return False
    return user.pk in active_admin_ids() and len(active_admin_ids()) <= 1


def _delegated_permissions(user) -> set[str]:
    return {f"{permission.content_type.app_label}.{permission.codename}" for permission in user.user_permissions.all()}


def _member_permissions(user) -> set[str]:
    permissions = set(_delegated_permissions(user))
    for group in user.groups.all():
        permissions.update(
            f"{permission.content_type.app_label}.{permission.codename}"
            for permission in group.permissions.all()
        )
    return permissions


def can_edit_role(actor, group, metadata, *, action: str = "update") -> bool:
    if actor is None or not actor.is_authenticated or not actor.is_active:
        return False
    operation = {
        "update": "role.update",
        "delete": "role.delete",
        "duplicate": "role.duplicate",
    }.get(action, "role.update")
    if not can(actor, operation):
        return False
    if metadata is None or metadata.protected:
        return False
    if actor.groups.filter(pk=group.pk).exists():
        return False
    if actor.is_superuser:
        return True
    if not _member_permissions(actor) >= set(
        f"{permission.content_type.app_label}.{permission.codename}"
        for permission in group.permissions.all()
    ):
        return False
    if group.user_set.filter(is_superuser=True, is_active=True).exists():
        return False
    if group.user_set.filter(
        is_active=True,
        groups__permissions__codename__in=sorted(ADMIN_PERMISSIONS),
    ).exists():
        return False
    for member in group.user_set.all().prefetch_related(
        "user_permissions__content_type",
        "groups__permissions__content_type",
    ):
        if not _member_permissions(member) <= _member_permissions(actor):
            return False
    return True


def can_manage_membership(actor, group, metadata, target, operation: str) -> bool:
    if operation not in {"assign", "revoke"}:
        return False
    if not can(actor, "role.membership.assign" if operation == "assign" else "role.membership.revoke"):
        return False
    if target is None or not target.is_active:
        return False
    if target.pk == actor.pk:
        return False
    if not actor.is_superuser and is_privileged(target):
        return False
    if not actor.is_superuser and not _member_permissions(actor) >= _member_permissions(target):
        return False
    if operation == "revoke" and is_last_active_admin(target):
        return False
    return True


def _active_global_assignment(user, group):
    return active_assignments(user, organization=None).filter(role=group).first()


def sync_membership(user, group, operation: str, actor, reason: str = ""):
    """Mirror the durable assignment and Django auth membership atomically.

    ``RoleAssignment`` is the durable record; ``Group.user_set`` remains the
    compatibility/auth mapping required by Django and rollback.  The caller must
    hold the write transaction.
    """

    with transaction.atomic():
        if operation == "assign":
            assignment, _ = grant_role(user, group, granted_by=actor, reason=reason)
            if not user.groups.filter(pk=group.pk).exists():
                user.groups.add(group)
            return assignment
        assignment = _active_global_assignment(user, group)
        if assignment is None:
            if user.groups.filter(pk=group.pk).exists():
                user.groups.remove(group)
                return None
            return None
        revoke_assignment(assignment, revoked_by=actor, reason=reason)
        user.groups.remove(group)
        return assignment


def require_can_manage_membership(actor, group, metadata, target, operation: str) -> None:
    if not can_manage_membership(actor, group, metadata, target, operation):
        raise PermissionDenied("This account or role cannot be modified in that way.")


def require_can_edit_role(actor, group, metadata, *, action: str = "update") -> None:
    if not can_edit_role(actor, group, metadata, action=action):
        raise PermissionDenied("This role is protected or outside your authority.")