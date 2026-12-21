"""Date / status derivation for opportunities (spec §6.8, §26).

All "now" lookups go through ``common.clock`` so tests can freeze time.
"""

from __future__ import annotations

from datetime import datetime, timedelta

from common.choices import AcceptanceStatus, DatePrecision
from common.clock import now as clock_now

# Deadline fields that can define the "next required action" for a user.
DEADLINE_FIELDS = (
    ("pre_registration_deadline", "pre_registration_deadline"),
    ("expression_of_interest_deadline", "expression_of_interest"),
    ("short_proposal_deadline", "short_proposal_deadline"),
    ("full_proposal_deadline", "full_proposal_deadline"),
    ("registration_deadline", "registration_deadline"),
    ("final_submission_deadline", "final_submission_deadline"),
)


def deadline_values(opportunity) -> list[datetime]:
    values: list[datetime] = []
    for field, _ in DEADLINE_FIELDS:
        value = getattr(opportunity, field, None)
        if value:
            values.append(value)
    extra = getattr(opportunity, "next_required_deadline", None)
    if extra:
        values.append(extra)
    return sorted(values)


def compute_next_required_deadline(opportunity, at: datetime | None = None, future_only: bool = False):
    at = at or clock_now()
    values = deadline_values(opportunity)
    if future_only:
        values = [value for value in values if value >= at]
    return values[0] if values else None


def derive_acceptance_status(opportunity, at: datetime | None = None) -> str:
    """Return an ``AcceptanceStatus`` value derived from the record's own data."""
    at = at or clock_now()

    if getattr(opportunity, "is_cancelled", False):
        return AcceptanceStatus.CANCELLED
    if getattr(opportunity, "is_suspended", False):
        return AcceptanceStatus.SUSPENDED
    if getattr(opportunity, "is_archived", False):
        return AcceptanceStatus.CLOSED
    if getattr(opportunity, "is_rolling", False) or getattr(opportunity, "rolling_acceptance", False):
        return AcceptanceStatus.ROLLING

    deadlines = deadline_values(opportunity)
    opening = getattr(opportunity, "opening_date", None)

    if opening and opening > at.date():
        return AcceptanceStatus.UPCOMING

    if not deadlines:
        return "unknown"

    if all(value < at for value in deadlines):
        return AcceptanceStatus.CLOSED
    if any(value >= at for value in deadlines):
        return AcceptanceStatus.OPEN
    return "unknown"


def deadline_precision_warning(opportunity) -> str | None:
    """Human readable note when a deadline lacks time information."""
    if opportunity.date_precision in {DatePrecision.DAY, DatePrecision.UNKNOWN} and any(
        getattr(opportunity, field, None) for field, _ in DEADLINE_FIELDS
    ):
        return "Deadline time is not announced; the date may represent end-of-day in the original timezone."
    return None


def shift_reminder(deadline: datetime, offset_minutes: int) -> datetime:
    return deadline - timedelta(minutes=offset_minutes)
