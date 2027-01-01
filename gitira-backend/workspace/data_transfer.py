"""Personal data export, versioned import and legacy localStorage migration (spec §28)."""

from __future__ import annotations

import csv
import io
import json
import zipfile
from datetime import datetime, time

from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework.exceptions import ValidationError

from common.choices import AlertEvent, AlertFrequency
from common.clock import now as clock_now

from .models import (
    AlertRule,
    CalendarEvent,
    ComparisonState,
    Folder,
    FolderItem,
    Notification,
    PersonalNote,
    PlannerTask,
    RecommendationFeedback,
    Reminder,
    SavedSearch,
    SearchHistory,
    UserConferenceState,
    UserOpportunityState,
    Watchlist,
)

EXPORT_VERSION = 1


def _data(serializer_cls, queryset):
    return serializer_cls(queryset, many=True).data


def export_personal_data(user) -> dict:
    """Build the full personal-data export payload (JSON-serializable)."""
    from accounts.models import UserPreferences, UserProfile
    from accounts.serializers import UserPreferencesSerializer, UserProfileSerializer

    from .serializers import (
        AlertRuleSerializer,
        CalendarEventSerializer,
        ComparisonStateSerializer,
        FolderItemSerializer,
        FolderSerializer,
        NotificationSerializer,
        PersonalNoteSerializer,
        PlannerTaskSerializer,
        RecommendationFeedbackSerializer,
        ReminderSerializer,
        SavedSearchSerializer,
        SearchHistorySerializer,
        UserConferenceStateSerializer,
        UserOpportunityStateSerializer,
        WatchlistSerializer,
    )

    profile, _ = UserProfile.objects.get_or_create(user=user)
    preferences, _ = UserPreferences.objects.get_or_create(user=user)
    return {
        "version": EXPORT_VERSION,
        "exported_at": clock_now().isoformat(),
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
        },
        "profile": UserProfileSerializer(profile).data,
        "preferences": UserPreferencesSerializer(preferences).data,
        "saved_opportunities": _data(
            UserOpportunityStateSerializer, UserOpportunityState.objects.filter(user=user, is_saved=True)
        ),
        "saved_conferences": _data(
            UserConferenceStateSerializer, UserConferenceState.objects.filter(user=user, is_saved=True)
        ),
        "folders": _data(FolderSerializer, Folder.objects.filter(user=user)),
        "folder_items": _data(FolderItemSerializer, FolderItem.objects.filter(folder__user=user)),
        "notes": _data(PersonalNoteSerializer, PersonalNote.objects.filter(user=user)),
        "tasks": _data(PlannerTaskSerializer, PlannerTask.objects.filter(user=user)),
        "calendar_events": _data(CalendarEventSerializer, CalendarEvent.objects.filter(user=user)),
        "reminders": _data(ReminderSerializer, Reminder.objects.filter(user=user)),
        "saved_searches": _data(SavedSearchSerializer, SavedSearch.objects.filter(user=user)),
        "alert_rules": _data(AlertRuleSerializer, AlertRule.objects.filter(user=user)),
        "watchlists": _data(WatchlistSerializer, Watchlist.objects.filter(user=user)),
        "notifications": _data(NotificationSerializer, Notification.objects.filter(user=user)),
        "comparison_states": _data(ComparisonStateSerializer, ComparisonState.objects.filter(user=user)),
        "search_history": _data(SearchHistorySerializer, SearchHistory.objects.filter(user=user)),
        "recommendation_feedback": _data(
            RecommendationFeedbackSerializer, RecommendationFeedback.objects.filter(user=user)
        ),
    }


def _csv_rows(rows) -> str:
    if not rows:
        return ""
    fieldnames: list[str] = []
    for row in rows:
        for key in row:
            if key not in fieldnames:
                fieldnames.append(key)
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=fieldnames)
    writer.writeheader()
    for row in rows:
        writer.writerow(
            {key: json.dumps(value, ensure_ascii=False) if isinstance(value, (dict, list)) else value
             for key, value in row.items()}
        )
    return buffer.getvalue()


def export_csv_archive(user) -> bytes:
    """Return a ZIP archive with one CSV file per personal-data section."""
    payload = export_personal_data(user)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for section, value in payload.items():
            if not isinstance(value, list):
                continue
            archive.writestr(f"{section}.csv", _csv_rows(value))
    return buffer.getvalue()


IMPORT_SECTIONS = {
    "notes": "ImportNoteSerializer",
    "tasks": "ImportTaskSerializer",
    "saved_searches": "ImportSavedSearchSerializer",
    "folders": "ImportFolderSerializer",
    "reminders": "ImportReminderSerializer",
    "calendar_events": "ImportCalendarEventSerializer",
}

IMPORT_MODELS = {
    "notes": PersonalNote,
    "tasks": PlannerTask,
    "saved_searches": SavedSearch,
    "folders": Folder,
    "reminders": Reminder,
    "calendar_events": CalendarEvent,
}


def import_workspace(user, payload: dict) -> dict:
    """Import validated personal data atomically. Never leaves a partial import."""
    preview = payload.get("preview", True)
    mode = payload.get("mode", "merge")
    if mode == "replace" and not payload.get("confirm_replace"):
        raise ValidationError({"confirm_replace": "Set confirm_replace=true to replace existing data."})

    results: dict[str, dict] = {}
    errors: dict[str, list] = {}
    with transaction.atomic():
        if not preview and mode == "replace":
            for model in IMPORT_MODELS.values():
                model.objects.filter(user=user).delete()
            UserConferenceState.objects.filter(user=user).delete()
        for section, model in IMPORT_MODELS.items():
            items = payload.get(section) or []
            created = skipped = 0
            for index, item in enumerate(items):
                existing = model.objects.filter(pk=item["id"]).first()
                if existing:
                    if existing.user_id != user.pk:
                        errors.setdefault(section, []).append(
                            {"index": index, "errors": {"id": ["An item ID is unavailable."]}}
                        )
                        continue
                    skipped += 1
                    continue
                if not preview:
                    model.objects.create(user=user, **item)
                created += 1
            results[section] = {
                "would_create" if preview else "created": created,
                "skipped": skipped,
            }

        conference_items = payload.get("saved_conferences") or []
        created = skipped = 0
        for item in conference_items:
            conference = item["conference"]
            if UserConferenceState.objects.filter(user=user, conference=conference).exists():
                skipped += 1
                continue
            if not preview:
                UserConferenceState.objects.create(
                    user=user,
                    conference=conference,
                    is_saved=True,
                    saved_at=clock_now(),
                    **{key: value for key, value in item.items() if key != "conference"},
                )
            created += 1
        results["saved_conferences"] = {
            "would_create" if preview else "created": created,
            "skipped": skipped,
        }

        folder_items = payload.get("folder_items") or []
        imported_folder_ids = {str(item["id"]) for item in payload.get("folders") or []}
        created = skipped = 0
        for index, item in enumerate(folder_items):
            folder_key = str(item["folder"])
            folder = Folder.objects.filter(pk=folder_key).first()
            if folder is not None and folder.user_id != user.pk:
                errors.setdefault("folder_items", []).append(
                    {"index": index, "errors": {"folder": ["Invalid folder."]}}
                )
                continue
            if folder is None:
                if folder_key not in imported_folder_ids:
                    errors.setdefault("folder_items", []).append(
                        {"index": index, "errors": {"folder": ["The folder must exist in the import or workspace."]}}
                    )
                    continue
                folder = Folder.objects.filter(pk=folder_key, user=user).first()
                if folder is None:
                    if preview:
                        created += 1
                        continue
                    errors.setdefault("folder_items", []).append(
                        {"index": index, "errors": {"folder": ["The folder must exist in the import or workspace."]}}
                    )
                    continue
            opportunity = item.get("opportunity")
            conference = item.get("conference")
            if FolderItem.objects.filter(
                folder=folder, opportunity=opportunity, conference=conference
            ).exists():
                skipped += 1
                continue
            if not preview:
                FolderItem.objects.create(
                    folder=folder, opportunity=opportunity, conference=conference
                )
            created += 1
        results["folder_items"] = {
            "would_create" if preview else "created": created,
            "skipped": skipped,
        }

        if errors:
            raise ValidationError({"import_errors": errors})
    return {"version": EXPORT_VERSION, "preview": preview, "mode": mode, "results": results}


def _find_opportunity(identifier, cache):
    from opportunities.models import Opportunity

    if not identifier:
        return None
    key = str(identifier)
    if key in cache:
        return cache[key]
    opportunity = (
        Opportunity.objects.filter(internal_id=key).first()
        or Opportunity.objects.filter(official_id=key).first()
        or Opportunity.objects.filter(reference_code=key).first()
        or Opportunity.objects.filter(slug=key).first()
    )
    cache[key] = opportunity
    return opportunity


def _parse_legacy_datetime(value):
    if not value:
        return None
    parsed = parse_datetime(str(value))
    if parsed is not None:
        return timezone.make_aware(parsed) if timezone.is_naive(parsed) else parsed
    day = parse_date(str(value))
    if day is not None:
        return timezone.make_aware(datetime.combine(day, time(9, 0)))
    return None


_LEGACY_EVENT_MAP = {
    "new": AlertEvent.NEW_OPPORTUNITY,
    "extension": AlertEvent.EXTENSION,
    "deadline": AlertEvent.DEADLINE_CHANGED,
    "funding": AlertEvent.FUNDING_CHANGED,
    "eligibility": AlertEvent.ELIGIBILITY_CHANGED,
    "documents": AlertEvent.DOCUMENTS_CHANGED,
    "suspended": AlertEvent.SUSPENDED,
    "cancelled": AlertEvent.CANCELLED,
    "reopened": AlertEvent.REOPENED,
    "round": AlertEvent.NEW_ROUND,
}

_LEGACY_FREQUENCY_MAP = {
    "immediate": AlertFrequency.IMMEDIATE,
    "daily": AlertFrequency.DAILY,
    "weekly": AlertFrequency.WEEKLY,
    "monthly": AlertFrequency.MONTHLY,
}


def import_legacy_atlas(user, data: dict, preview: bool = True) -> dict:
    """Migrate the legacy ``atlas-data`` localStorage object into the backend."""
    if not isinstance(data, dict):
        raise ValidationError({"detail": "Legacy payload must be an object."})
    cache: dict = {}
    results = {
        "saved_opportunities": {"would_create" if preview else "created": 0, "skipped": 0},
        "folders": {"would_create" if preview else "created": 0, "skipped": 0},
        "folder_items": {"would_create" if preview else "created": 0, "skipped": 0},
        "reminders": {"would_create" if preview else "created": 0, "skipped": 0},
        "saved_searches": {"would_create" if preview else "created": 0, "skipped": 0},
        "search_history": {"would_create" if preview else "created": 0, "skipped": 0},
    }
    errors: list[dict] = []
    created_key = "would_create" if preview else "created"

    def bump(section, field="created"):
        results[section][f"{created_key}" if field == "created" else field] += 1

    with transaction.atomic():
        for identifier in data.get("saved") or []:
            opportunity = _find_opportunity(identifier, cache)
            if not opportunity:
                errors.append({"section": "saved", "id": str(identifier), "error": "unknown opportunity"})
                continue
            state = UserOpportunityState.objects.filter(user=user, opportunity=opportunity).first()
            if state and state.is_saved:
                bump("saved_opportunities", "skipped")
                continue
            if not preview:
                if state:
                    state.is_saved = True
                    state.save(update_fields=["is_saved", "updated_at"])
                else:
                    UserOpportunityState.objects.create(
                        user=user, opportunity=opportunity, is_saved=True, saved_at=clock_now()
                    )
            bump("saved_opportunities")

        for identifier in data.get("compare") or []:
            opportunity = _find_opportunity(identifier, cache)
            if not opportunity:
                continue
            if not preview:
                state, _ = UserOpportunityState.objects.get_or_create(user=user, opportunity=opportunity)
                if not state.is_compared:
                    state.is_compared = True
                    state.save(update_fields=["is_compared", "updated_at"])

        for identifier in data.get("viewed") or []:
            opportunity = _find_opportunity(identifier, cache)
            if not opportunity:
                continue
            if not preview:
                state, _ = UserOpportunityState.objects.get_or_create(user=user, opportunity=opportunity)
                state.mark_viewed()
                state.save(update_fields=["viewed_at", "last_viewed_at", "updated_at"])

        for name, identifiers in (data.get("folders") or {}).items():
            if not name:
                continue
            folder = Folder.objects.filter(user=user, name=name).first()
            if folder:
                bump("folders", "skipped")
            else:
                if not preview:
                    folder = Folder.objects.create(user=user, name=name)
                bump("folders")
            for identifier in identifiers or []:
                opportunity = _find_opportunity(identifier, cache)
                if not opportunity:
                    continue
                if not preview:
                    _, was_created = FolderItem.objects.get_or_create(folder=folder, opportunity=opportunity)
                    bump("folder_items", "created" if was_created else "skipped")
                else:
                    bump("folder_items")

        for identifier, when in (data.get("reminders") or {}).items():
            opportunity = _find_opportunity(identifier, cache)
            remind_at = _parse_legacy_datetime(when)
            if not opportunity or remind_at is None:
                errors.append({"section": "reminders", "id": str(identifier), "error": "invalid reminder"})
                continue
            exists = Reminder.objects.filter(
                user=user, opportunity=opportunity, remind_at=remind_at, is_manual=True
            ).exists()
            if exists:
                bump("reminders", "skipped")
                continue
            if not preview:
                Reminder.objects.create(
                    user=user, opportunity=opportunity, remind_at=remind_at, is_manual=True
                )
            bump("reminders")

        for watch in data.get("watches") or []:
            if not isinstance(watch, dict) or not watch.get("name"):
                continue
            query_filters = watch.get("query") or {}
            query_text = str(query_filters.get("q", "")) if isinstance(query_filters, dict) else ""
            name = str(watch["name"])[:250]
            saved = SavedSearch.objects.filter(user=user, name=name).first()
            if saved:
                bump("saved_searches", "skipped")
            else:
                if not preview:
                    saved = SavedSearch.objects.create(
                        user=user,
                        name=name,
                        query=query_text[:500],
                        filters=query_filters if isinstance(query_filters, dict) else {},
                        alert_settings={"event": watch.get("event", ""), "period": watch.get("period", "")},
                    )
                    event_key = str(watch.get("event", "new")).lower()
                    AlertRule.objects.create(
                        user=user,
                        saved_search=saved,
                        event_types=[_LEGACY_EVENT_MAP.get(event_key, AlertEvent.NEW_OPPORTUNITY)],
                        frequency=_LEGACY_FREQUENCY_MAP.get(
                            str(watch.get("period", "daily")).lower(), AlertFrequency.DAILY
                        ),
                    )
                bump("saved_searches")

        for query in data.get("recent") or []:
            if not query:
                continue
            if not preview and not SearchHistory.objects.filter(user=user, query=str(query)[:500]).exists():
                SearchHistory.objects.create(user=user, query=str(query)[:500])
            bump("search_history")

    return {"version": EXPORT_VERSION, "preview": preview, "results": results, "errors": errors}
