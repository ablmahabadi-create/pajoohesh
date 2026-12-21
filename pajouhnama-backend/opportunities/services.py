"""Domain services for opportunities (kept out of views/serializers)."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from django.db import transaction
from rest_framework.exceptions import ValidationError

from common.choices import AcceptanceStatus, PublicationStatus
from common.clock import now as clock_now
from common.exceptions import Conflict

from .dates import compute_next_required_deadline


def _audit(actor, action, opportunity, metadata=None):
    from audit.models import AuditLog

    AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        target_type="opportunity",
        target_id=str(opportunity.pk),
        metadata=metadata or {},
    )


@transaction.atomic
def publish_opportunity(opportunity, actor=None):
    opportunity.publication_status = PublicationStatus.PUBLISHED
    opportunity.published_at = opportunity.published_at or clock_now()
    opportunity.next_required_deadline = compute_next_required_deadline(opportunity)
    opportunity.version = (opportunity.version or 1) + 1
    opportunity.save()
    opportunity.refresh_search_text()
    _audit(actor, "publish", opportunity)
    return opportunity


@transaction.atomic
def apply_status_change(opportunity, acceptance_status: str, actor=None, note: str = "", version=None):
    """Change acceptance status and cascade the side effects required by spec §17.7."""
    previous = opportunity.acceptance_status
    opportunity.acceptance_status = acceptance_status
    if acceptance_status in {AcceptanceStatus.CLOSED, AcceptanceStatus.CANCELLED, AcceptanceStatus.SUSPENDED}:
        opportunity.is_actionable = False
    if acceptance_status == AcceptanceStatus.CANCELLED:
        opportunity.is_cancelled = True
    if acceptance_status == AcceptanceStatus.SUSPENDED:
        opportunity.is_suspended = True
    opportunity.version = (opportunity.version or 1) + 1
    opportunity.save()

    from .models import ChangeEvent

    ChangeEvent.objects.create(
        opportunity=opportunity,
        event_type="status_changed",
        changed_field="acceptance_status",
        old_value=previous,
        new_value=acceptance_status,
        description=note,
        version=version or 1,
    )

    if acceptance_status in {AcceptanceStatus.CLOSED, AcceptanceStatus.CANCELLED, AcceptanceStatus.SUSPENDED}:
        _stop_dependent_reminders(opportunity)
    _notify(opportunity, acceptance_status, version)
    _audit(actor, f"status:{acceptance_status}", opportunity, {"note": note})
    return opportunity


def _stop_dependent_reminders(opportunity):
    from workspace.models import Reminder

    Reminder.objects.filter(opportunity=opportunity, is_manual=False, is_active=True).update(is_active=False)


def _notify(opportunity, acceptance_status, version):
    from workspace.notifications import notify_saved_searches_of_event

    event_map = {
        AcceptanceStatus.CANCELLED: "cancelled",
        AcceptanceStatus.SUSPENDED: "suspended",
    }
    event = event_map.get(acceptance_status)
    if event:
        notify_saved_searches_of_event(event, opportunity, version=version)


def _json_safe(value):
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    return value


def _revision_editable_fields() -> set[str]:
    from .serializers import OpportunityWriteSerializer

    serializer = OpportunityWriteSerializer()
    read_only = set(serializer.Meta.read_only_fields)
    return set(serializer.fields) - read_only


@transaction.atomic
def create_revision(opportunity, payload, actor=None):
    """Create a draft revision for a record without mutating the live record."""
    from .models import OpportunityRevision
    from .serializers import OpportunityWriteSerializer

    if not isinstance(payload, dict) or not payload:
        raise ValidationError({"payload": "A non-empty object of fields is required."})
    unknown = sorted(set(payload) - _revision_editable_fields())
    if unknown:
        raise ValidationError({"payload": f"Unsupported or read-only fields: {', '.join(unknown)}"})
    serializer = OpportunityWriteSerializer(instance=opportunity, data=payload, partial=True)
    serializer.is_valid(raise_exception=True)
    OpportunityRevision.objects.filter(
        opportunity=opportunity, status=OpportunityRevision.STATUS_DRAFT
    ).update(status=OpportunityRevision.STATUS_SUPERSEDED)
    revision = OpportunityRevision.objects.create(
        opportunity=opportunity,
        payload=payload,
        base_version=opportunity.version,
        created_by=actor if getattr(actor, "is_authenticated", False) else None,
    )
    _audit(actor, "revision:create", opportunity, {"revision_id": str(revision.id), "fields": sorted(payload)})
    return revision


@transaction.atomic
def review_revision(revision, status: str, actor=None, notes: str = ""):
    from .models import OpportunityRevision

    if status not in {OpportunityRevision.STATUS_APPROVED, OpportunityRevision.STATUS_REJECTED}:
        raise ValidationError({"review_status": "Review status must be 'approved' or 'rejected'."})
    if revision.status != OpportunityRevision.STATUS_DRAFT:
        raise ValidationError({"status": "Only draft revisions can be reviewed."})
    revision.status = status
    revision.reviewed_by = actor if getattr(actor, "is_authenticated", False) else None
    revision.review_notes = notes
    revision.reviewed_at = clock_now()
    revision.save(update_fields=["status", "reviewed_by", "review_notes", "reviewed_at", "updated_at"])
    _audit(actor, f"revision:{status}", revision.opportunity, {"revision_id": str(revision.id), "notes": notes})
    return revision


@transaction.atomic
def publish_revision(revision, actor=None):
    """Apply an approved revision to the live record, tracking the change and version."""
    from .models import ChangeEvent, OpportunityRevision
    from .serializers import OpportunityWriteSerializer

    if revision.status != OpportunityRevision.STATUS_APPROVED:
        raise ValidationError({"status": "Revision must be approved before publication."})
    opportunity = revision.opportunity
    if opportunity.version != revision.base_version:
        raise Conflict()
    before = {field: _json_safe(getattr(opportunity, field, None)) for field in revision.payload}
    serializer = OpportunityWriteSerializer(instance=opportunity, data=revision.payload, partial=True)
    serializer.is_valid(raise_exception=True)
    opportunity = serializer.save(version=opportunity.version + 1)
    opportunity.refresh_search_text()
    ChangeEvent.objects.create(
        opportunity=opportunity,
        event_type="revision_published",
        changed_field=",".join(sorted(revision.payload)),
        old_value=before,
        new_value=revision.payload,
        description=revision.review_notes,
        version=opportunity.version,
    )
    revision.status = OpportunityRevision.STATUS_PUBLISHED
    revision.published_at = clock_now()
    revision.save(update_fields=["status", "published_at", "updated_at"])
    _audit(actor, "revision:publish", opportunity, {"revision_id": str(revision.id), "fields": sorted(revision.payload)})
    return opportunity
