from datetime import datetime

from django.contrib.auth import get_user_model
from django.db.models import Q
from django.utils import timezone

from .models import RoleAssignment


def active_assignments(user, now: datetime | None = None, organization=None):
    """Return non-revoked assignments active at ``now`` in the given scope."""

    moment = now or timezone.now()
    qs = RoleAssignment.objects.filter(
        user=user,
        revoked_at__isnull=True,
        starts_at__lte=moment,
    ).filter(Q(ends_at__isnull=True) | Q(ends_at__gt=moment))
    if organization is None:
        qs = qs.filter(scope=RoleAssignment.Scope.GLOBAL, organization__isnull=True)
    else:
        qs = qs.filter(
            Q(scope=RoleAssignment.Scope.GLOBAL, organization__isnull=True)
            | Q(scope=RoleAssignment.Scope.ORGANIZATION, organization=organization)
        )
    return qs


def effective_role_names(user, now: datetime | None = None, organization=None) -> set[str]:
    return set(
        active_assignments(user, now, organization).values_list("role__name", flat=True)
    )


def has_role(user, role_name: str, now: datetime | None = None, organization=None) -> bool:
    return active_assignments(user, now, organization).filter(role__name=role_name).exists()


def grant_role(
    user,
    role,
    *,
    scope: str | None = None,
    organization=None,
    granted_by=None,
    reason: str = "",
    starts_at=None,
    ends_at=None,
):
    """Create an active assignment idempotently; expired/revoked rows get a new row."""

    if scope is None:
        scope = RoleAssignment.Scope.ORGANIZATION if organization is not None else RoleAssignment.Scope.GLOBAL

    if scope not in {RoleAssignment.Scope.GLOBAL, RoleAssignment.Scope.ORGANIZATION}:
        raise ValueError("Invalid assignment scope.")
    if scope == RoleAssignment.Scope.ORGANIZATION and organization is None:
        raise ValueError("Organization is required for organizational scope.")
    if scope == RoleAssignment.Scope.GLOBAL and organization is not None:
        raise ValueError("Global scope must not include an organization.")

    existing = active_assignments(user, None, organization).filter(role=role).first()
    if existing is not None:
        return existing, False

    assignment = RoleAssignment(
        user=user,
        role=role,
        scope=scope,
        organization=organization if scope == RoleAssignment.Scope.ORGANIZATION else None,
        reason=reason,
        granted_by=granted_by,
        starts_at=starts_at or timezone.now(),
        ends_at=ends_at,
    )
    assignment.save()
    return assignment, True


def revoke_assignment(assignment, revoked_by=None, reason: str = "", now=None) -> RoleAssignment:
    moment = now or timezone.now()
    assignment.revoked_at = moment
    assignment.revoked_by = revoked_by
    assignment.revoke_reason = reason
    assignment.save(update_fields=["revoked_at", "revoked_by", "revoke_reason", "updated_at"])
    return assignment


def reconcile_legacy_assignments() -> dict[str, int]:
    """Backfill legacy Group membership without deleting or reactivating rows."""

    from django.contrib.auth.models import Group

    created = 0
    skipped = 0
    for user in get_user_model().objects.all():
        for group in Group.objects.filter(user=user):
            exists = RoleAssignment.objects.filter(
                user=user,
                role=group,
                scope=RoleAssignment.Scope.GLOBAL,
                organization=None,
            ).exists()
            if exists:
                skipped += 1
                continue
            RoleAssignment.objects.create(
                user=user,
                role=group,
                scope=RoleAssignment.Scope.GLOBAL,
                organization=None,
                source="legacy",
                reason="legacy membership",
                starts_at=user.date_joined,
            )
            created += 1
    return {"created": created, "skipped": skipped}