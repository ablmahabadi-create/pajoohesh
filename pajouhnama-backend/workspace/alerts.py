"""Event matching, watchlists and scheduled alert delivery (spec section 25)."""

from __future__ import annotations

from datetime import timedelta
from functools import reduce
from operator import or_

from django.db.models import F, Q

from common.choices import AlertEvent, AlertFrequency, PublicationStatus
from common.clock import now as clock_now

DIGEST_WINDOWS = {
    AlertFrequency.DAILY: timedelta(days=1),
    AlertFrequency.WEEKLY: timedelta(weeks=1),
    AlertFrequency.MONTHLY: timedelta(days=30),
}

TITLES = {
    AlertEvent.NEW_OPPORTUNITY: {"fa": "فرصت پژوهشی جدید", "en": "New research opportunity"},
    AlertEvent.EXTENSION: {"fa": "تمدید مهلت", "en": "Deadline extended"},
    AlertEvent.DEADLINE_CHANGED: {"fa": "تغییر مهلت", "en": "Deadline changed"},
    AlertEvent.FUNDING_CHANGED: {"fa": "تغییر مبلغ", "en": "Funding changed"},
    AlertEvent.ELIGIBILITY_CHANGED: {"fa": "تغییر شرایط", "en": "Eligibility changed"},
    AlertEvent.DOCUMENTS_CHANGED: {"fa": "تغییر مدارک", "en": "Documents changed"},
    AlertEvent.SUSPENDED: {"fa": "تعلیق فرصت", "en": "Opportunity suspended"},
    AlertEvent.CANCELLED: {"fa": "لغو فرصت", "en": "Opportunity cancelled"},
    AlertEvent.REOPENED: {"fa": "بازگشایی فرصت", "en": "Opportunity reopened"},
    AlertEvent.NEW_ROUND: {"fa": "دور جدید", "en": "New round"},
    AlertEvent.UPCOMING_DEADLINE: {"fa": "نزدیک شدن مهلت", "en": "Upcoming deadline"},
}


def event_title(event_type: str, language: str = "fa") -> str:
    labels = TITLES.get(event_type)
    if not labels:
        return str(event_type).replace("_", " ").title()
    return labels.get(language, labels["en"])


def search_engine():
    from search.engine import SearchEngine
    from search.glossary import build_maps

    expansion, related = build_maps()
    return SearchEngine(expansion, related)


def saved_search_params(saved_search):
    from opportunities.filters import OpportunityFilter

    if not isinstance(saved_search.filters, dict):
        return None
    params = dict(saved_search.filters)
    if saved_search.collection_type:
        params["collection_type"] = saved_search.collection_type
    if set(params) - set(OpportunityFilter.base_filters):
        return None
    return params


def matching_opportunities(saved_search, queryset, engine=None):
    """Return published opportunities matching a saved search, or ``None`` when invalid."""
    from opportunities.filters import OpportunityFilter
    from search.engine import parse_query

    params = saved_search_params(saved_search)
    if params is None:
        return None
    filterset = OpportunityFilter(params, queryset=queryset)
    if not filterset.is_valid():
        return None
    scoped = filterset.qs.distinct()
    if not saved_search.query:
        return list(scoped)
    engine = engine or search_engine()
    return [hit.obj for hit in engine.search(parse_query(saved_search.query), scoped, [])["hits"]]


def opportunity_matches_saved_search(saved_search, opportunity, engine=None) -> bool:
    from opportunities.filters import OpportunityFilter
    from search.engine import parse_query

    params = saved_search_params(saved_search)
    if params is None:
        return False
    queryset = type(opportunity).objects.filter(
        pk=opportunity.pk, publication_status=PublicationStatus.PUBLISHED
    )
    filterset = OpportunityFilter(params, queryset=queryset)
    if not filterset.is_valid() or not filterset.qs.exists():
        return False
    if not saved_search.query:
        return True
    engine = engine or search_engine()
    return bool(engine.search(parse_query(saved_search.query), filterset.qs, [])["hits"])


def run_saved_search_digests(frequency: str) -> int:
    """Notify users about newly published records matching non-immediate saved searches."""
    from opportunities.models import Opportunity

    from .models import AlertRule
    from .notifications import create_notification

    window = DIGEST_WINDOWS.get(frequency)
    if window is None:
        return 0
    engine = search_engine()
    created = 0
    rules = (
        AlertRule.objects.filter(
            is_active=True,
            frequency=frequency,
            saved_search__is_active=True,
            saved_search__user_id=F("user_id"),
        )
        .select_related("user", "saved_search")
    )
    for rule in rules:
        if rule.event_types and AlertEvent.NEW_OPPORTUNITY not in rule.event_types:
            continue
        saved_search = rule.saved_search
        since = rule.last_run_at or (clock_now() - window)
        queryset = Opportunity.objects.filter(
            publication_status=PublicationStatus.PUBLISHED, published_at__gt=since
        )
        matches = matching_opportunities(saved_search, queryset, engine)
        if matches is None:
            continue
        for opportunity in matches:
            _, was_created = create_notification(
                rule.user,
                title=f"{event_title(AlertEvent.NEW_OPPORTUNITY, rule.language)}: {saved_search.name}",
                event_type=AlertEvent.NEW_OPPORTUNITY,
                opportunity=opportunity,
                saved_search=saved_search,
                version=f"digest:{frequency}",
            )
            created += int(was_created)
        rule.last_run_at = clock_now()
        rule.save(update_fields=["last_run_at", "updated_at"])
    return created


def matching_watchlists(opportunity):
    from .models import Watchlist

    conditions = []
    if opportunity.program_id:
        conditions.append(Q(watch_type="program", program_id=opportunity.program_id))
    organization_ids = list(opportunity.organizations.values_list("pk", flat=True))
    if organization_ids:
        conditions.append(Q(watch_type="organization", organization_id__in=organization_ids))
    discipline_ids = list(opportunity.disciplines.values_list("pk", flat=True))
    if discipline_ids:
        conditions.append(Q(watch_type="discipline", discipline_id__in=discipline_ids))
    country_ids = list(opportunity.countries.values_list("pk", flat=True))
    if country_ids:
        conditions.append(Q(watch_type="country", country_id__in=country_ids))
    if not conditions:
        return Watchlist.objects.none()
    return Watchlist.objects.filter(reduce(or_, conditions), notify=True).select_related("user").distinct()


def notify_watchlists_of_opportunity(opportunity, event_type=AlertEvent.NEW_OPPORTUNITY, version=None) -> int:
    from .notifications import create_notification

    created = 0
    for watch in matching_watchlists(opportunity):
        _, was_created = create_notification(
            watch.user,
            title=event_title(event_type, "fa"),
            event_type=event_type,
            opportunity=opportunity,
            version=version,
        )
        created += int(was_created)
    return created
