"""Bilingual search engine (spec §15).

Design goals:
* Correct Persian/Arabic normalization (reuse ``common.normalization``).
* A transparent, deterministic priority ordering (tiers 1..8).
* No fabricated relevance percentages.
* Exact bilingual equivalents are searched; merely *related* concepts are kept
  in a separate ``related`` bucket unless the caller explicitly expands.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from functools import reduce
from operator import and_, or_

from django.db import connection
from django.db.models import Case, F, Q, QuerySet, Value, When

from common.normalization import normalize_for_search, search_tokens
from common.choices import PublicationStatus

TIER_OFFICIAL_ID = 1
TIER_INTERNAL_ID = 2
TIER_TITLE = 3
TIER_ALT_TITLE = 4
TIER_KEYWORDS = 5
TIER_EQUIVALENT = 6
TIER_SUMMARY = 7
TIER_OTHER = 8

TIER_LABELS = {
    TIER_OFFICIAL_ID: "official_identifier",
    TIER_INTERNAL_ID: "internal_identifier",
    TIER_TITLE: "title",
    TIER_ALT_TITLE: "alternative_title",
    TIER_KEYWORDS: "keywords",
    TIER_EQUIVALENT: "cross_language_equivalent",
    TIER_SUMMARY: "summary",
    TIER_OTHER: "other_fields",
}

MATCH_MODES = {"all_words", "any_word", "exact_phrase"}


@dataclass
class ParsedQuery:
    raw: str
    normalized: str
    tokens: list[str] = field(default_factory=list)
    excluded: list[str] = field(default_factory=list)
    mode: str = "all_words"
    title_only: bool = False
    official_identifier_only: bool = False


@dataclass
class SearchHit:
    record_type: str
    record_id: str
    tier: int
    matched_field: str
    matched_terms: list[str]
    obj: object = None
    sort_key: tuple = ()


def parse_query(raw: str, mode: str | None = None, title_only: bool = False,
                official_identifier_only: bool = False) -> ParsedQuery:
    excluded: list[str] = []
    terms: list[str] = []
    for chunk in (raw or "").split():
        if chunk.startswith("-") and len(chunk) > 1:
            excluded.append(normalize_for_search(chunk[1:]))
        else:
            terms.append(chunk)
    normalized = normalize_for_search(" ".join(terms))
    parsed_mode = mode or ("exact_phrase" if _looks_like_phrase(raw) else "all_words")
    if parsed_mode not in MATCH_MODES:
        parsed_mode = "all_words"
    return ParsedQuery(
        raw=raw or "",
        normalized=normalized,
        tokens=search_tokens(normalized),
        excluded=excluded,
        mode=parsed_mode,
        title_only=title_only,
        official_identifier_only=official_identifier_only,
    )


def _looks_like_phrase(raw: str) -> bool:
    text = (raw or "").strip()
    return len(text) > 2 and text.startswith('"') and text.endswith('"')


def _text_matches(haystack: str, query: ParsedQuery) -> bool:
    if not query.tokens:
        return True
    haystack = haystack or ""
    if query.mode == "exact_phrase":
        return query.normalized in haystack
    if query.mode == "any_word":
        return any(token in haystack for token in query.tokens)
    return all(token in haystack for token in query.tokens)


def _contains_excluded(text: str, excluded: list[str]) -> bool:
    return any(token and token in (text or "") for token in excluded)


class SearchEngine:
    """Ranks opportunities and research needs against a parsed query."""

    def __init__(self, expansion_map: dict | None = None, related_map: dict | None = None):
        # normalized query phrase -> list of counterpart phrases (exact equivalents)
        self.expansion_map = expansion_map or {}
        self.related_map = related_map or {}

    # -- record field helpers ------------------------------------------------
    @staticmethod
    def _alt_titles(obj) -> list[str]:
        values: list[str] = []
        for value in getattr(obj, "alternative_titles", []) or []:
            values.append(str(value))
        localized = getattr(obj, "localized_titles", {}) or {}
        values.extend(str(v) for v in localized.values())
        short_title = getattr(obj, "short_title", "")
        if short_title:
            values.append(short_title)
        acronym = getattr(obj, "acronym", "")
        if acronym:
            values.append(acronym)
        return values

    @staticmethod
    def _keyword_text(obj) -> str:
        if obj.__class__.__name__ == "Opportunity":
            keywords = [keyword.keyword for keyword in obj.keywords.all()]
        elif obj.__class__.__name__ == "Conference":
            topics = []
            for topic in getattr(obj, "scientific_topics", []) or []:
                if isinstance(topic, dict):
                    topics.extend(str(value) for value in topic.values())
                else:
                    topics.append(str(topic))
            keywords = topics + [getattr(obj, "acronym", "")]
        else:
            keywords = getattr(obj, "keywords", []) or []
        return " ".join(str(k) for k in keywords)

    @staticmethod
    def _title(obj) -> str:
        parts = [
            getattr(obj, "original_title", ""),
            getattr(obj, "title", ""),
            getattr(obj, "title_fa", ""),
            getattr(obj, "title_en", ""),
            (getattr(obj, "localized_titles", {}) or {}).get("fa", ""),
            (getattr(obj, "localized_titles", {}) or {}).get("en", ""),
        ]
        return " ".join(str(p) for p in parts if p)

    # -- ranking -------------------------------------------------------------
    def _rank(self, obj, record_type: str, query: ParsedQuery) -> SearchHit | None:
        official = normalize_for_search(getattr(obj, "official_id", ""))
        internal = normalize_for_search(getattr(obj, "internal_id", ""))
        title = normalize_for_search(self._title(obj))
        alts = normalize_for_search(" ".join(self._alt_titles(obj)))
        keywords = normalize_for_search(self._keyword_text(obj))
        summary = normalize_for_search(
            " ".join(
                [
                    getattr(obj, "summary", ""),
                    getattr(obj, "problem_statement", ""),
                    getattr(obj, "main_objective", ""),
                    getattr(obj, "introduction_fa", ""),
                    getattr(obj, "introduction_en", ""),
                ]
            )
        )
        full = getattr(obj, "search_text", "") or ""

        if _contains_excluded(full, query.excluded):
            return None
        if query.official_identifier_only:
            if query.normalized and query.normalized == official:
                return self._hit(obj, record_type, TIER_OFFICIAL_ID, "official_id", [query.raw])
            return None

        expansions = self._expansions(query)

        if query.title_only:
            tiers: list[tuple[int, str, str]] = [
                (TIER_TITLE, "title", title),
                (TIER_ALT_TITLE, "alternative_title", alts),
            ]
        else:
            tiers = [
                (TIER_OFFICIAL_ID, "official_id", official),
                (TIER_INTERNAL_ID, "internal_id", internal),
                (TIER_TITLE, "title", title),
                (TIER_ALT_TITLE, "alternative_title", alts),
                (TIER_KEYWORDS, "keywords", keywords),
                (TIER_SUMMARY, "summary", summary),
                (TIER_OTHER, "search_text", full),
            ]

        for tier, field_name, haystack in tiers:
            if not haystack:
                continue
            if tier > TIER_EQUIVALENT and any(term and term in full for term in expansions):
                return self._hit(obj, record_type, TIER_EQUIVALENT, "cross_language_equivalent", expansions)
            if tier in (TIER_OFFICIAL_ID, TIER_INTERNAL_ID) and query.normalized != haystack:
                continue
            if _text_matches(haystack, query):
                return self._hit(obj, record_type, tier, field_name, query.tokens)
        if query.title_only and any(term and term in title for term in expansions):
            return self._hit(obj, record_type, TIER_EQUIVALENT, "cross_language_equivalent", expansions)
        return None

    def _expansions(self, query: ParsedQuery) -> list[str]:
        values: list[str] = []
        if query.normalized in self.expansion_map:
            values.extend(self.expansion_map[query.normalized])
        for token in query.tokens:
            values.extend(self.expansion_map.get(token, []))
        return list(dict.fromkeys(values))

    def related_terms(self, query: ParsedQuery) -> list[str]:
        values: list[str] = []
        if query.normalized in self.related_map:
            values.extend(self.related_map[query.normalized])
        for token in query.tokens:
            values.extend(self.related_map.get(token, []))
        return list(dict.fromkeys(values))

    @staticmethod
    def _hit(obj, record_type, tier, field_name, terms) -> SearchHit:
        published = getattr(obj, "publication_date", None) or getattr(obj, "published_at", None)
        sort_key = (tier, -_timestamp(published), str(obj.pk))
        return SearchHit(
            record_type=record_type,
            record_id=str(obj.pk),
            tier=tier,
            matched_field=field_name,
            matched_terms=list(terms),
            obj=obj,
            sort_key=sort_key,
        )

    # -- public API ----------------------------------------------------------
    def search(self, query: ParsedQuery, opportunities, needs, conferences=None, limit: int | None = None) -> dict:
        opportunities = self._candidates(opportunities, query)
        needs = self._candidates(needs, query)
        conferences = self._candidates(conferences if conferences is not None else [], query)
        opportunities = list(opportunities if limit is None else opportunities[:limit])
        needs = list(needs if limit is None else needs[:limit])
        conferences = list(conferences if limit is None else conferences[:limit])
        hits: list[SearchHit] = []
        for obj in opportunities:
            hit = self._rank(obj, "opportunity", query)
            if hit:
                hits.append(hit)
        for obj in needs:
            hit = self._rank(obj, "research_need", query)
            if hit:
                hits.append(hit)
        for obj in conferences:
            hit = self._rank(obj, "conference", query)
            if hit:
                hits.append(hit)
        hits.sort(key=lambda h: h.sort_key)

        related: list[dict] = []
        related_terms = self.related_terms(query)
        if related_terms:
            seen = {h.record_id for h in hits}
            for obj in opportunities + needs + conferences:
                if str(obj.pk) in seen:
                    continue
                hit = next((candidate for term in related_terms
                            if (candidate := self._rank(obj, _record_type(obj), parse_query(term, mode="exact_phrase")))), None)
                if hit:
                    related.append(
                        {
                            "record_type": hit.record_type,
                            "record_id": hit.record_id,
                            "matched_field": hit.matched_field,
                            "obj": obj,
                        }
                    )
        return {"hits": hits, "related": related, "related_terms": related_terms}

    def _candidates(self, queryset, query):
        if not isinstance(queryset, QuerySet):
            return queryset
        if connection.vendor == "postgresql" and query.tokens:
            terms = list(query.tokens) + self._expansions(query) + self.related_terms(query)
            for related in self.related_terms(query):
                terms.extend(self._expansions(parse_query(related, mode="exact_phrase")))
            terms = list(dict.fromkeys(term for term in terms if term))
            if terms:
                condition = reduce(or_, (Q(search_text__contains=term) for term in terms))
                queryset = queryset.filter(condition | Q(search_text=""))
        if query.tokens and getattr(getattr(queryset, "model", None), "__name__", "") in {"Opportunity", "ResearchNeed"}:
            queryset = self._order_by_db_tier(queryset, query)
        return queryset

    @staticmethod
    def _field_match_q(field: str, query: ParsedQuery) -> Q:
        if query.mode == "exact_phrase":
            return Q(**{f"{field}__icontains": query.normalized})
        clauses = [Q(**{f"{field}__icontains": token}) for token in query.tokens]
        if not clauses:
            return Q(pk__in=[])
        return reduce(or_, clauses) if query.mode == "any_word" else reduce(and_, clauses)

    def _order_by_db_tier(self, queryset, query: ParsedQuery):
        """Pre-order candidates in the database so limited slices keep best matches.

        The final tier is still verified in Python by ``_rank`` (which also handles
        glossary expansion and exclusions), but ordering here keeps DB-side ranking
        meaningful for large result sets and ``limit`` cut-offs.
        """
        raw = (query.raw or "").strip()
        whens = []
        if raw:
            whens.append((Q(official_id__iexact=raw), TIER_OFFICIAL_ID))
            whens.append((Q(internal_id__iexact=raw), TIER_INTERNAL_ID))
        whens.append((self._field_match_q("original_title", query), TIER_TITLE))
        whens.append((self._field_match_q("short_title", query), TIER_ALT_TITLE))
        whens.append((self._field_match_q("summary", query), TIER_SUMMARY))
        whens.append((self._field_match_q("search_text", query), TIER_OTHER))
        return (
            queryset.annotate(
                db_tier=Case(*[When(condition, then=Value(tier)) for condition, tier in whens], default=Value(TIER_OTHER + 1))
            )
            .order_by("db_tier", F("publication_date").desc(nulls_last=True), "pk")
            .distinct()
        )


def _record_type(obj) -> str:
    name = obj.__class__.__name__
    if name == "Opportunity":
        return "opportunity"
    if name == "Conference":
        return "conference"
    return "research_need"


def _timestamp(value):
    if value is None:
        return 0.0
    if hasattr(value, "timestamp"):
        try:
            return value.timestamp()
        except (ValueError, OSError):
            return 0.0
    return 0.0


def published_opportunities():
    from opportunities.models import Opportunity

    return Opportunity.objects.filter(publication_status=PublicationStatus.PUBLISHED).prefetch_related("keywords", "disciplines", "countries", "organizations")


def published_needs():
    from research_needs.models import ResearchNeed

    return ResearchNeed.objects.filter(publication_status=PublicationStatus.PUBLISHED)


def published_conferences():
    from conferences.models import Conference

    return Conference.objects.filter(publication_status=PublicationStatus.PUBLISHED).prefetch_related(
        "disciplines", "organizers", "sponsors", "indexings"
    )
