"""Deduplication helpers (spec §24).

Two records publishing the same opportunity from different sources must be
detectable without silently merging them. A human makes the final decision.
"""

from __future__ import annotations

from common.choices import DeduplicationStatus
from common.normalization import normalize_for_search


def identity_payload(opportunity) -> dict:
    return {
        "official_id": normalize_for_search(opportunity.official_id),
        "internal_id": normalize_for_search(opportunity.internal_id),
        "source_record_id": opportunity.source_record_id,
        "official_url": opportunity.original_source_url or opportunity.official_announcement_url,
        "normalized_title": normalize_for_search(opportunity.original_title),
        "organization_ids": sorted(
            str(pk) for pk in opportunity.organizations.values_list("pk", flat=True)
        ),
        "program_id": str(opportunity.program_id) if opportunity.program_id else "",
        "topic_code": opportunity.topic_code,
    }


def fingerprint(opportunity) -> str:
    payload = identity_payload(opportunity)
    parts = [
        payload["official_id"] or payload["source_record_id"] or payload["official_url"] or "",
        payload["normalized_title"],
        ",".join(payload["organization_ids"]),
        payload["program_id"],
        payload["topic_code"],
    ]
    return "|".join(part for part in parts if part)


def find_possible_duplicates(opportunity) -> list:
    """Return other opportunities that likely represent the same call."""
    from .models import Opportunity

    payload = identity_payload(opportunity)
    candidates = Opportunity.objects.exclude(pk=opportunity.pk)
    matches = []
    for candidate in candidates.only("id", "official_id", "source_record_id", "original_title", "topic_code"):
        candidate_key = normalize_for_search(candidate.original_title)
        official_match = (
            payload["official_id"]
            and payload["official_id"] == normalize_for_search(candidate.official_id)
        )
        if official_match:
            matches.append(candidate)
            continue
        if payload["source_record_id"] and payload["source_record_id"] == candidate.source_record_id:
            matches.append(candidate)
            continue
        if payload["normalized_title"] and payload["normalized_title"] == candidate_key:
            matches.append(candidate)
    return matches


def refresh_dedup_record(opportunity) -> str:
    """Create/update the deduplication record and return the resulting status."""
    from .models import DeduplicationRecord

    payload = identity_payload(opportunity)
    duplicates = find_possible_duplicates(opportunity)
    status = DeduplicationStatus.UNIQUE
    if duplicates:
        status = DeduplicationStatus.POSSIBLE_DUPLICATE
    if opportunity.canonical_record_id:
        status = DeduplicationStatus.MERGED

    DeduplicationRecord.objects.update_or_create(
        opportunity=opportunity,
        defaults={
            "canonical_record": opportunity.canonical_record,
            "source_record_id": payload["source_record_id"],
            "external_identifiers": {
                "official_id": payload["official_id"],
                "official_url": payload["official_url"],
            },
            "normalized_title": payload["normalized_title"][:500],
            "organization_ids": payload["organization_ids"],
            "program": opportunity.program,
            "topic_code": payload["topic_code"],
            "source_url": payload["official_url"] or "",
            "possible_duplicate_status": status,
        },
    )
    return status
