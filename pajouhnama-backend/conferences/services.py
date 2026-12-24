"""Domain services for academic conferences (editorial workflow + extensions)."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from common.choices import PublicationStatus
from common.clock import now as clock_now
from common.exceptions import Conflict

from .models import (
    EXTENDABLE_DEADLINE_FIELDS,
    Conference,
    ConferenceDeadlineExtension,
    ConferenceIndexing,
    ConferenceRevision,
)

PAPER_FIELDS = {"acceptance_start", "abstract_deadline", "paper_deadline", "result_announcement", "final_version_deadline"}


def _audit(actor, action, conference, metadata=None):
    from audit.models import AuditLog

    AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        target_type="conference",
        target_id=str(conference.pk),
        metadata=metadata or {},
    )


@transaction.atomic
def publish_conference(conference, actor=None):
    if conference.review_status not in {"reviewed", "approved"} or not conference.last_reviewed_at:
        raise ValidationError({"review_status": "A completed review is required before publication."})
    conference.publication_status = PublicationStatus.PUBLISHED
    conference.published_at = conference.published_at or clock_now()
    conference.version = (conference.version or 1) + 1
    conference.save()
    conference.refresh_search_text()
    _audit(actor, "conference:publish", conference)
    return conference


@transaction.atomic
def review_conference(conference, review_status: str, actor=None, notes: str = ""):
    if review_status not in {"reviewed", "approved", "rejected", "needs_revision"}:
        raise ValidationError({"review_status": "Invalid review status."})
    conference.review_status = review_status
    conference.review_notes = notes
    conference.reviewer_reference = str(getattr(actor, "pk", ""))
    conference.last_reviewed_at = clock_now()
    conference.version = (conference.version or 1) + 1
    conference.save(
        update_fields=[
            "review_status", "review_notes", "reviewer_reference", "last_reviewed_at", "version", "updated_at",
        ]
    )
    _audit(actor, f"conference:review:{review_status}", conference, {"notes": notes})
    return conference


@transaction.atomic
def archive_conference(conference, actor=None):
    conference.publication_status = PublicationStatus.ARCHIVED
    conference.version = (conference.version or 1) + 1
    conference.save()
    _audit(actor, "conference:archive", conference)
    return conference


@transaction.atomic
def extend_deadline(conference, field_name: str, new_value, actor=None, reason: str = ""):
    """Extend one deadline to a later time and keep an immutable history record."""
    if field_name not in EXTENDABLE_DEADLINE_FIELDS:
        raise ValidationError({"field_name": "This field is not an extendable deadline."})
    if new_value is None:
        raise ValidationError({"new_value": "A new deadline value is required."})
    if timezone.is_naive(new_value):
        raise ValidationError({"new_value": "The deadline must include timezone information."})
    old_value = getattr(conference, field_name)
    if old_value and new_value <= old_value:
        raise ValidationError({"new_value": "The new deadline must be later than the current one."})
    if not old_value and new_value <= timezone.now():
        raise ValidationError({"new_value": "The new deadline must be in the future."})
    entry = ConferenceDeadlineExtension.objects.create(
        conference=conference,
        field_name=field_name,
        old_value=old_value,
        new_value=new_value,
        reason=reason,
        extended_by=actor if getattr(actor, "is_authenticated", False) else None,
    )
    setattr(conference, field_name, new_value)
    if field_name in PAPER_FIELDS:
        conference.is_extended = True
    conference.version = (conference.version or 1) + 1
    conference.save()
    _audit(
        actor,
        "conference:deadline_extension",
        conference,
        {"field": field_name, "old": old_value.isoformat() if old_value else None, "new": new_value.isoformat(), "reason": reason},
    )
    return entry


def _writable_fields() -> set[str]:
    from .serializers import ConferenceWriteSerializer

    serializer = ConferenceWriteSerializer()
    return set(serializer.fields) - set(serializer.Meta.read_only_fields)


@transaction.atomic
def create_revision(conference, payload, actor=None):
    from .serializers import ConferenceWriteSerializer

    if not isinstance(payload, dict) or not payload:
        raise ValidationError({"payload": "A non-empty object of fields is required."})
    unknown = sorted(set(payload) - _writable_fields())
    if unknown:
        raise ValidationError({"payload": f"Unsupported or read-only fields: {', '.join(unknown)}"})
    serializer = ConferenceWriteSerializer(instance=conference, data=payload, partial=True)
    serializer.is_valid(raise_exception=True)
    ConferenceRevision.objects.filter(conference=conference, status=ConferenceRevision.STATUS_DRAFT).update(
        status=ConferenceRevision.STATUS_SUPERSEDED
    )
    revision = ConferenceRevision.objects.create(
        conference=conference,
        payload=payload,
        base_version=conference.version,
        created_by=actor if getattr(actor, "is_authenticated", False) else None,
    )
    _audit(actor, "conference:revision_create", conference, {"revision_id": str(revision.id), "fields": sorted(payload)})
    return revision


@transaction.atomic
def review_revision(revision, status: str, actor=None, notes: str = ""):
    if status not in {ConferenceRevision.STATUS_APPROVED, ConferenceRevision.STATUS_REJECTED}:
        raise ValidationError({"review_status": "Review status must be 'approved' or 'rejected'."})
    if revision.status != ConferenceRevision.STATUS_DRAFT:
        raise ValidationError({"status": "Only draft revisions can be reviewed."})
    revision.status = status
    revision.reviewed_by = actor if getattr(actor, "is_authenticated", False) else None
    revision.review_notes = notes
    revision.reviewed_at = clock_now()
    revision.save(update_fields=["status", "reviewed_by", "review_notes", "reviewed_at", "updated_at"])
    _audit(actor, f"conference:revision_{status}", revision.conference, {"revision_id": str(revision.id), "notes": notes})
    return revision


@transaction.atomic
def publish_revision(revision, actor=None):
    from .serializers import ConferenceWriteSerializer

    if revision.status != ConferenceRevision.STATUS_APPROVED:
        raise ValidationError({"status": "Revision must be approved before publication."})
    conference = revision.conference
    if conference.version != revision.base_version:
        raise Conflict()
    serializer = ConferenceWriteSerializer(instance=conference, data=revision.payload, partial=True)
    serializer.is_valid(raise_exception=True)
    conference = serializer.save(version=conference.version + 1)
    conference.refresh_search_text()
    revision.status = ConferenceRevision.STATUS_PUBLISHED
    revision.published_at = clock_now()
    revision.save(update_fields=["status", "published_at", "updated_at"])
    _audit(actor, "conference:revision_publish", conference, {"revision_id": str(revision.id), "fields": sorted(revision.payload)})
    return conference


@transaction.atomic
def verify_indexing(indexing: ConferenceIndexing, status: str, actor=None, evidence_url: str = "", notes: str = ""):
    """Separate an organizer claim from independent verification. Never auto-verifies."""
    from common.choices import IndexVerificationStatus

    if status not in {
        IndexVerificationStatus.ORGANIZER_CLAIM,
        IndexVerificationStatus.INDEPENDENTLY_VERIFIED,
        IndexVerificationStatus.REJECTED,
        IndexVerificationStatus.UNKNOWN,
    }:
        raise ValidationError({"verification_status": "Invalid verification status."})
    if status == IndexVerificationStatus.INDEPENDENTLY_VERIFIED and not (evidence_url or indexing.evidence_url):
        raise ValidationError({"evidence_url": "Independent verification requires an evidence URL."})
    indexing.verification_status = status
    if evidence_url:
        indexing.evidence_url = evidence_url
    indexing.notes = notes or indexing.notes
    if status == IndexVerificationStatus.INDEPENDENTLY_VERIFIED:
        indexing.verified_at = clock_now()
        indexing.verified_by = actor if getattr(actor, "is_authenticated", False) else None
    else:
        indexing.verified_at = None
        indexing.verified_by = None
    indexing.save()
    _audit(actor, f"conference:indexing_{status}", indexing.conference, {"indexing_id": indexing.pk, "index_name": indexing.index_name})
    return indexing


def deadline_events(conference: Conference) -> list[dict]:
    """Timeline entries exposed to the detail page and the public calendar."""
    entries = [
        ("acceptance_start", "Acceptance starts"),
        ("abstract_deadline", "Abstract deadline"),
        ("paper_deadline", "Paper deadline"),
        ("result_announcement", "Result announcement"),
        ("final_version_deadline", "Final version deadline"),
        ("early_registration_deadline", "Early registration deadline"),
        ("registration_deadline", "Registration deadline"),
        ("start_date", "Conference start"),
        ("end_date", "Conference end"),
    ]
    result = []
    for field_name, label in entries:
        value = getattr(conference, field_name)
        if value:
            result.append({"field": field_name, "label": label, "date": value})
    result.sort(key=lambda entry: entry["date"])
    return result
