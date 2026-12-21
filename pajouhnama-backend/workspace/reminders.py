"""Reminder scheduling helpers (spec §17.7, §25).

* Dependent reminders follow the official deadline when it changes.
* Manual reminders are never touched automatically.
* Duplicate events are prevented via a deterministic deduplication key.
"""

from __future__ import annotations

from datetime import timedelta

from common.choices import ReminderType
from common.clock import now as clock_now
from opportunities.dates import compute_next_required_deadline

OFFSETS = {
    ReminderType.SAME_DAY: timedelta(0),
    ReminderType.ONE_DAY_BEFORE: timedelta(days=1),
    ReminderType.THREE_DAYS_BEFORE: timedelta(days=3),
    ReminderType.ONE_WEEK_BEFORE: timedelta(weeks=1),
    ReminderType.TWO_WEEKS_BEFORE: timedelta(weeks=2),
    ReminderType.ONE_MONTH_BEFORE: timedelta(days=30),
}


def compute_remind_at(deadline, reminder_type: str, custom_offset_minutes: int | None = None):
    if reminder_type == ReminderType.CUSTOM:
        if custom_offset_minutes is None:
            raise ValueError("custom_offset_minutes is required for a custom reminder")
        return deadline - timedelta(minutes=custom_offset_minutes)
    offset = OFFSETS.get(reminder_type)
    if offset is None:
        raise ValueError(f"Unsupported reminder type: {reminder_type}")
    return deadline - offset


def dedup_key(user_id, opportunity_id, reminder_type) -> str:
    return f"{user_id}:{opportunity_id}:{reminder_type}"


def create_reminder(user, opportunity, reminder_type: str, at=None, custom_offset_minutes=None):
    from .models import Reminder

    at = at or clock_now()
    deadline = opportunity.next_required_deadline or compute_next_required_deadline(opportunity, at)
    if deadline is None:
        return None
    remind_at = compute_remind_at(deadline, reminder_type, custom_offset_minutes)
    reminder, _ = Reminder.objects.update_or_create(
        user=user,
        deduplication_key=dedup_key(user.pk, opportunity.pk, reminder_type),
        defaults={
            "opportunity": opportunity,
            "reminder_type": reminder_type,
            "custom_offset_minutes": custom_offset_minutes,
            "remind_at": remind_at,
            "reference_deadline": deadline,
            "is_manual": False,
            "is_active": True,
        },
    )
    return reminder


def reschedule_opportunity_reminders(opportunity):
    """Update every dependent (non-manual) reminder after a deadline change."""
    from .models import Reminder

    new_deadline = opportunity.next_required_deadline or compute_next_required_deadline(opportunity)
    if new_deadline is None:
        return 0
    updated = 0
    reminders = Reminder.objects.filter(opportunity=opportunity, is_manual=False, is_active=True)
    for reminder in reminders:
        reminder.remind_at = compute_remind_at(
            new_deadline, reminder.reminder_type, reminder.custom_offset_minutes
        )
        reminder.reference_deadline = new_deadline
        reminder.save(update_fields=["remind_at", "reference_deadline", "updated_at"])
        updated += 1
    return updated
