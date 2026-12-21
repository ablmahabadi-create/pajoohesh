"""Management CSV/JSON batch import for opportunities (spec §28).

Features: schema validation, per-row error report, preview, atomic apply,
batch records, and rollback of applied batches.
"""

from __future__ import annotations

import csv
import io
import json
from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from django.db import models, transaction
from django.utils import timezone

from audit.models import ImportBatch

from .models import Opportunity
from .serializers import OpportunityWriteSerializer

IMPORTABLE_FIELDS = {
    "slug", "internal_id", "official_id", "source_record_id", "reference_code",
    "opportunity_type", "program_name", "program_round", "program_year", "call_code",
    "topic_code", "original_title", "original_language", "localized_titles", "short_title",
    "localized_summaries", "original_source_url", "localized_descriptions", "summary",
    "background", "problem_statement", "research_need", "main_objective", "scope",
    "expected_outputs", "deliverables", "support_types", "funding_mechanism", "currency",
    "original_currency_label", "minimum_amount", "maximum_amount", "fixed_amount",
    "per_project_minimum", "per_project_maximum", "total_program_budget", "annual_budget",
    "multi_year_budget", "amount_basis", "funding_duration", "number_of_awards",
    "co_funding_required", "co_funding_amount", "co_funding_percentage",
    "indirect_costs_allowed", "indirect_cost_rate", "eligible_costs", "ineligible_costs",
    "non_financial_support", "payment_method", "financial_notes", "original_publication_date",
    "publication_date", "opening_date", "reopening_date", "registration_deadline",
    "pre_registration_deadline", "expression_of_interest_deadline", "short_proposal_deadline",
    "full_proposal_deadline", "final_submission_deadline", "extension_date",
    "project_start_date", "project_end_date", "project_duration", "project_duration_unit",
    "original_timezone", "original_calendar", "date_precision", "rolling_acceptance",
    "mandatory_pre_registration", "official_announcement_url", "official_program_url",
    "application_url", "registration_url", "guidelines_url", "application_form_url",
    "faq_url", "submission_platform", "required_documents", "optional_documents",
    "document_list", "eligibility_conditions", "local_host_required",
    "physical_presence_required", "remote_participation_allowed",
    "international_participation_allowed", "iran_participation_status", "iran_execution_status",
    "geographic_restrictions", "geographic_notes", "acceptance_status", "validity_status",
    "is_extended", "has_amendment", "is_rolling", "is_actionable", "is_cancelled",
    "is_suspended", "is_archived",
}


def parse_csv(content: str) -> list[dict]:
    reader = csv.DictReader(io.StringIO(content))
    return [dict(row) for row in reader]


def parse_json(content: str) -> list[dict]:
    data = json.loads(content)
    if isinstance(data, dict):
        data = data.get("rows") or data.get("records") or data.get("items")
    if not isinstance(data, list):
        raise ValueError("JSON import must be a list of objects or an object with a 'rows' list.")
    return data


def _coerce_row(row: dict) -> dict:
    cleaned: dict = {}
    for key, value in row.items():
        if key not in IMPORTABLE_FIELDS:
            cleaned[key] = value
            continue
        field = Opportunity._meta.get_field(key)
        if isinstance(field, models.JSONField) and isinstance(value, str):
            text = value.strip()
            if text == "":
                value = None
            else:
                try:
                    value = json.loads(text)
                except json.JSONDecodeError:
                    pass
        elif isinstance(field, models.BooleanField) and isinstance(value, str):
            lowered = value.strip().lower()
            if lowered in {"true", "1", "yes"}:
                value = True
            elif lowered in {"false", "0", "no"}:
                value = False
            elif lowered == "":
                value = None
        elif value == "" and field.null:
            value = None
        cleaned[key] = value
    return cleaned


def _json_safe(value):
    if isinstance(value, Decimal):
        return str(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    return value


def _find_existing(row: dict):
    internal_id = row.get("internal_id")
    slug = row.get("slug")
    if internal_id:
        existing = Opportunity.objects.filter(internal_id=internal_id).first()
        if existing:
            return existing
    if slug:
        return Opportunity.objects.filter(slug=slug).first()
    return None


def _validate_rows(rows: list[dict]):
    validated: list[dict] = []
    errors: list[dict] = []
    for index, raw in enumerate(rows, start=1):
        if not isinstance(raw, dict):
            errors.append({"row": index, "errors": {"row": ["Row must be an object."]}})
            continue
        row = _coerce_row(raw)
        unknown = sorted(set(row) - IMPORTABLE_FIELDS)
        if unknown:
            errors.append({"row": index, "errors": {"unsupported_fields": unknown}})
            continue
        if not row.get("internal_id") and not row.get("slug"):
            errors.append({"row": index, "errors": {"internal_id": ["internal_id or slug is required."]}})
            continue
        existing = _find_existing(row)
        serializer = OpportunityWriteSerializer(
            instance=existing, data=row, partial=existing is not None
        )
        if not serializer.is_valid():
            errors.append({"row": index, "errors": serializer.errors})
            continue
        validated.append({"row": index, "instance": existing, "data": row, "serializer": serializer})
    return validated, errors


def run_import(actor, rows: list[dict], source_format: str = "json", preview: bool = True) -> dict:
    """Validate and optionally apply a batch of opportunity rows."""
    validated, errors = _validate_rows(rows)
    total = len(rows)
    if errors:
        batch = None
        if not preview:
            batch = ImportBatch.objects.create(
                actor=actor, dataset="opportunities", source_format=source_format,
                status=ImportBatch.STATUS_FAILED, total_rows=total,
                error_rows=len(errors), errors=errors,
            )
        return {
            "ok": False, "preview": preview, "total_rows": total,
            "created": 0, "updated": 0, "errors": errors,
            "batch_id": str(batch.id) if batch else None,
        }

    would_create = sum(1 for item in validated if item["instance"] is None)
    would_update = len(validated) - would_create
    if preview:
        return {
            "ok": True, "preview": True, "total_rows": total,
            "would_create": would_create, "would_update": would_update, "errors": [],
        }

    created_ids: list[str] = []
    updated_snapshots: list[dict] = []
    with transaction.atomic():
        for item in validated:
            instance = item["instance"]
            serializer = item["serializer"]
            if instance is None:
                opportunity = serializer.save()
                created_ids.append(str(opportunity.pk))
            else:
                before = {
                    field: _json_safe(getattr(instance, field))
                    for field in item["data"]
                    if field in IMPORTABLE_FIELDS and hasattr(instance, field)
                }
                serializer.save(version=instance.version + 1)
                updated_snapshots.append({"id": str(instance.pk), "before": before})
        batch = ImportBatch.objects.create(
            actor=actor, dataset="opportunities", source_format=source_format,
            status=ImportBatch.STATUS_APPLIED, total_rows=total,
            created_rows=len(created_ids), updated_rows=len(updated_snapshots),
            created_ids=created_ids, updated_snapshots=updated_snapshots,
            applied_at=timezone.now(),
        )
    return {
        "ok": True, "preview": False, "total_rows": total,
        "created": len(created_ids), "updated": len(updated_snapshots),
        "errors": [], "batch_id": str(batch.id),
    }


def rollback_import_batch(batch_id, actor=None) -> dict:
    batch = ImportBatch.objects.get(pk=batch_id)
    if batch.status != ImportBatch.STATUS_APPLIED:
        raise ValueError("Only applied batches can be rolled back.")
    deleted = 0
    restored = 0
    with transaction.atomic():
        if batch.created_ids:
            deleted, _ = Opportunity.objects.filter(pk__in=batch.created_ids).delete()
        for snapshot in batch.updated_snapshots:
            opportunity = Opportunity.objects.filter(pk=snapshot["id"]).first()
            if not opportunity:
                continue
            serializer = OpportunityWriteSerializer(
                instance=opportunity, data=snapshot["before"], partial=True
            )
            if serializer.is_valid():
                serializer.save(version=opportunity.version + 1)
                restored += 1
        batch.status = ImportBatch.STATUS_ROLLED_BACK
        batch.rolled_back_at = timezone.now()
        batch.save(update_fields=["status", "rolled_back_at"])
    return {"ok": True, "deleted": deleted, "restored": restored, "batch_id": str(batch.id)}
