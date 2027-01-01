"""Central, read-only role/permission decision policy for Gitira.

The service is deliberately independent of Django's ``user.has_perm`` shortcut:
a decision requires at least one permission-carrying group. Direct
``user_permissions`` grants alone are not enough for a role decision.

This module is a decision engine, not an authorization bypass. It does not
mutate users, groups, permissions, or audit data. Existing role endpoints keep
their current behavior until the owner explicitly enables a policy switch.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Iterable

from django.contrib.auth.models import Group
from django.utils import timezone

ROLE_GROUPS = {
    "admin": {"Super Admin", "Admin"},
    "editor": {"Editor"},
    "reviewer": {"Reviewer"},
    "source_manager": {"Source Manager"},
    "support": {"Support"},
}
VALID_ROLE_NAMES = frozenset(name for names in ROLE_GROUPS.values() for name in names)


@dataclass(frozen=True)
class Operation:
    code: str
    permission: str
    resource: str
    description: str


@dataclass(frozen=True)
class Decision:
    allowed: bool
    operation: str
    reason_code: str
    role_sources: tuple[str, ...] = field(default_factory=tuple)
    permission_source: str = "none"
    decided_at: datetime | None = None


OPERATIONS: dict[str, Operation] = {
    "role.list": Operation("role.list", "gitira_list_roles", "roles", "List roles"),
    "role.retrieve": Operation("role.retrieve", "gitira_view_role", "roles", "View role details"),
    "role.members": Operation("role.members", "gitira_view_role_members", "roles", "List role members"),
    "role.members.search": Operation("role.members.search", "gitira_view_role_members", "roles", "Search role members"),
    "role.capabilities": Operation("role.capabilities", "gitira_view_role", "roles", "View role capabilities"),
    "role.create": Operation("role.create", "gitira_create_role", "roles", "Create a role"),
    "role.update": Operation("role.update", "gitira_update_role", "roles", "Update a role"),
    "role.delete": Operation("role.delete", "gitira_delete_role", "roles", "Delete a role"),
    "role.duplicate": Operation("role.duplicate", "gitira_duplicate_role", "roles", "Duplicate a role"),
    "role.membership.assign": Operation("role.membership.assign", "gitira_assign_role", "roles", "Assign a role to a user"),
    "role.membership.revoke": Operation("role.membership.revoke", "gitira_remove_role", "roles", "Remove a role from a user"),
    "role.members.eligible": Operation("role.members.eligible", "gitira_assign_role", "roles", "List eligible role members"),
    "role.permission_catalog": Operation("role.permission_catalog", "gitira_view_role_catalog", "roles", "View the role permission catalog"),
    "role.permissions.read": Operation("role.permissions.read", "gitira_view_role_permissions", "roles", "View role permissions"),
    "role.permissions.write": Operation("role.permissions.write", "gitira_manage_role_permissions", "roles", "Manage role permissions"),
}


def _deny(operation: str, reason: str, at: datetime | None) -> Decision:
    return Decision(False, operation, reason, (), "none", at or timezone.now())


def evaluate(user, operation: str, at: datetime | None = None) -> Decision:
    """Return a deterministic decision for one operation and actor.

    Superusers are allowed by Django's normal superuser bypass. For everyone
    else, the operation permission must be held by at least one group; a direct
    user permission alone does not satisfy the role policy.
    """

    if operation not in OPERATIONS:
        return _deny(operation, "unknown_operation", at)
    op = OPERATIONS[operation]
    if user is None or not user.is_authenticated:
        return _deny(op.code, "anonymous", at)
    if not user.is_active:
        return _deny(op.code, "inactive", at)
    if user.is_superuser:
        return Decision(True, op.code, "superuser", ("superuser",), "superuser", at or timezone.now())

    granted = tuple(
        Group.objects.filter(user=user, permissions__codename=op.permission)
        .values_list("name", flat=True)
        .distinct()
        .order_by("name")
    )
    if not granted:
        return _deny(op.code, "permission_missing", at)
    return Decision(True, op.code, "allowed_role", granted, "group", at or timezone.now())


def describe(user, operation: str, at: datetime | None = None) -> Decision:
    """Public alias for callers that need a stable, non-throwing result."""

    return evaluate(user, operation, at=at)


def catalogue() -> list[dict[str, str]]:
    return [
        {
            "code": op.code,
            "permission": f"auth.{op.permission}",
            "resource": op.resource,
            "description": op.description,
        }
        for op in OPERATIONS.values()
    ]


def operation_for_permission(codename: str) -> Iterable[str]:
    return (code for code, op in OPERATIONS.items() if op.permission == codename)