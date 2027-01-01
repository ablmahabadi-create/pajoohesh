from celery import shared_task
from django.db import transaction

from common.choices import AlertEvent, PublicationStatus
from common.clock import now
from workspace.models import Reminder
from workspace.notifications import create_notification


@shared_task
def deliver_due_reminders():
    delivered = 0
    reminder_ids = list(Reminder.objects.filter(is_active=True, is_cancelled=False, last_triggered_at__isnull=True, remind_at__lte=now()).values_list("pk", flat=True))
    for reminder_id in reminder_ids:
        with transaction.atomic():
            reminder = Reminder.objects.select_for_update().select_related("user").filter(pk=reminder_id).first()
            if not reminder or not reminder.is_active or reminder.is_cancelled or reminder.last_triggered_at is not None or reminder.remind_at > now():
                continue
            create_notification(
                reminder.user,
                title="Research reminder",
                description=reminder.notes,
                event_type="upcoming_deadline",
                opportunity=reminder.opportunity,
                version=str(reminder.pk),
            )
            reminder.last_triggered_at = now()
            reminder.save(update_fields=["last_triggered_at", "updated_at"])
            delivered += 1
    return delivered


@shared_task
def deliver_saved_search_digests(frequency):
    """Send digest notifications for saved searches with the given frequency."""
    from workspace.alerts import run_saved_search_digests

    return run_saved_search_digests(frequency)


@shared_task
def scan_upcoming_deadlines(days=7):
    """Notify matching saved searches and watchlists about imminent deadlines."""
    from datetime import timedelta

    from opportunities.models import Opportunity
    from workspace.notifications import notify_saved_searches_of_event

    current = now()
    horizon = current + timedelta(days=days)
    opportunities = (
        Opportunity.objects.filter(
            publication_status=PublicationStatus.PUBLISHED,
            is_actionable=True,
            next_required_deadline__gt=current,
            next_required_deadline__lte=horizon,
        )
        .select_related("program")
        .prefetch_related("organizations", "disciplines", "countries")
    )
    notified = 0
    for opportunity in opportunities:
        version = opportunity.next_required_deadline.isoformat()
        notified += notify_saved_searches_of_event(
            AlertEvent.UPCOMING_DEADLINE, opportunity, version=version
        )
    return notified
