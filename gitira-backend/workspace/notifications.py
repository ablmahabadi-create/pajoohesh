"""Notification creation with duplicate suppression (spec §17.10, §25)."""

from __future__ import annotations

from django.db.models import F

from common.clock import now as clock_now


def build_dedup_key(user_id, opportunity_id, event_type, version=None) -> str:
    parts = [str(user_id), str(opportunity_id or ""), str(event_type)]
    if version is not None:
        parts.append(str(version))
    return ":".join(parts)


def create_notification(
    user,
    *,
    title,
    event_type,
    opportunity=None,
    saved_search=None,
    version=None,
    description="",
    previous_value=None,
    new_value=None,
    action_url="",
    importance="normal",
    at=None,
):
    from .models import Notification

    key = build_dedup_key(user.pk, getattr(opportunity, "pk", None), event_type, version)
    notification, created = Notification.objects.get_or_create(
        user=user,
        deduplication_key=key,
        defaults={
            "title": title,
            "description": description,
            "event_type": event_type,
            "opportunity": opportunity,
            "saved_search": saved_search,
            "occurred_at": at or clock_now(),
            "previous_value": previous_value,
            "new_value": new_value,
            "action_url": action_url,
            "importance": importance,
        },
    )
    return notification, created


def notify_saved_searches_of_event(event_type, opportunity, version=None, **kwargs):
    """Create one notification per matching saved search, without duplicates."""
    from .models import AlertRule
    from .alerts import event_title, notify_watchlists_of_opportunity, opportunity_matches_saved_search, search_engine

    created = 0
    rules = AlertRule.objects.filter(is_active=True, saved_search__is_active=True, saved_search__user_id=F("user_id"), channel="in_app", frequency="immediate").select_related("user", "saved_search")
    engine = search_engine()
    for rule in rules:
        if event_type not in rule.event_types:
            continue
        saved_search = rule.saved_search
        if not opportunity_matches_saved_search(saved_search, opportunity, engine):
            continue
        _, was_created = create_notification(
            rule.user,
            title=f"{event_title(event_type, rule.language)}: {saved_search.name}",
            event_type=event_type,
            opportunity=opportunity,
            saved_search=saved_search,
            version=version,
            **kwargs,
        )
        created += int(was_created)
    created += notify_watchlists_of_opportunity(opportunity, event_type=event_type, version=version)
    return created
