from django.db.models import Count
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError

from common.pagination import StandardPagination
from opportunities.filters import OpportunityFilter
from conferences.serializers import ConferenceListSerializer
from opportunities.serializers import OpportunityListSerializer
from research_needs.serializers import ResearchNeedSerializer

from .engine import SearchEngine, parse_query, published_conferences, published_needs, published_opportunities
from .glossary import build_maps
from .models import GlossaryTerm


def _engine() -> SearchEngine:
    expansion, related = build_maps()
    return SearchEngine(expansion, related)


def _serialize_hit(record_type, record_id, matched_field, obj, tier=None):
    if record_type == "opportunity":
        payload = OpportunityListSerializer(obj).data
    elif record_type == "conference":
        payload = ConferenceListSerializer(obj).data
    else:
        payload = ResearchNeedSerializer(obj).data
    result = {
        "record_type": record_type,
        "id": record_id,
        "matched_field": matched_field,
        "data": payload,
    }
    if tier is not None:
        result["rank_tier"] = tier
    return result


def _search(params):
    query = parse_query(
        params.get("q", ""),
        mode=params.get("mode"),
        title_only=params.get("title_only") in {"1", "true", "yes"},
        official_identifier_only=params.get("official_identifier_only") in {"1", "true", "yes"},
    )
    filterset = OpportunityFilter(params, queryset=published_opportunities())
    if not filterset.is_valid():
        raise ValidationError(filterset.errors)
    opportunities = filterset.qs.distinct()
    needs = published_needs()
    conferences = published_conferences()
    collection = params.get("collection_type")
    if collection == "needs":
        opportunities = opportunities.none()
        conferences = conferences.none()
    elif collection == "conferences":
        opportunities = opportunities.none()
        needs = needs.none()
    elif collection and collection != "all":
        needs = needs.none()
        conferences = conferences.none()
    return query, _engine().search(query, opportunities, needs, conferences=conferences)


class SearchView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["search"])
    def get(self, request):
        params = request.GET
        query, outcome = _search(params)
        expand = params.get("expand") in {"1", "true", "yes"}

        hits = outcome["hits"]
        related = outcome["related"]

        if expand and related:
            from .engine import SearchHit, TIER_OTHER

            hits.extend(SearchHit(record_type=item["record_type"], record_id=item["record_id"],
                                  tier=TIER_OTHER, matched_field=item["matched_field"],
                                  matched_terms=outcome["related_terms"], obj=item["obj"])
                        for item in related)
            related = []

        paginator = StandardPagination()
        page = paginator.paginate_queryset(hits, request, view=self)
        results = [
            _serialize_hit(hit.record_type, hit.record_id, hit.matched_field, hit.obj, hit.tier)
            for hit in page
        ]
        response = paginator.get_paginated_response(results)
        response.data["query"] = {
            "raw": query.raw,
            "normalized": query.normalized,
            "mode": query.mode,
            "expanded": expand,
        }
        response.data["related"] = [
            _serialize_hit(item["record_type"], item["record_id"], item["matched_field"], item["obj"])
            for item in related
        ]
        response.data["related_terms"] = outcome["related_terms"]
        return response


class SearchFacetsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["search"])
    def get(self, request):
        _, outcome = _search(request.GET)
        hits = outcome["hits"]
        if request.GET.get("expand") in {"1", "true", "yes"}:
            hits = list(hits) + outcome["related"]
        identifiers = [hit.record_id if hasattr(hit, "record_id") else hit["record_id"] for hit in hits if (hit.record_type if hasattr(hit, "record_type") else hit["record_type"]) == "opportunity"]
        queryset = published_opportunities().filter(pk__in=identifiers).distinct()

        def counts(field):
            rows = queryset.values(field).annotate(count=Count("id", distinct=True)).order_by("-count")
            return [{"value": r[field], "count": r["count"]} for r in rows if r[field] not in (None, "")]

        record_type_counts: dict[str, int] = {}
        for hit in hits:
            kind = hit.record_type if hasattr(hit, "record_type") else hit["record_type"]
            record_type_counts[kind] = record_type_counts.get(kind, 0) + 1

        discipline_rows = (
            queryset.values("disciplines__name_fa")
            .annotate(count=Count("id", distinct=True))
            .order_by("-count")
        )
        return Response(
            {
                "count": len(hits),
                "facets": {
                    "record_type": [{"value": key, "count": value} for key, value in record_type_counts.items()],
                    "opportunity_type": counts("opportunity_type"),
                    "acceptance_status": counts("acceptance_status"),
                    "currency": counts("currency"),
                    "discipline": [
                        {"value": r["disciplines__name_fa"], "count": r["count"]}
                        for r in discipline_rows
                        if r["disciplines__name_fa"]
                    ],
                },
            }
        )


class SearchSuggestionsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["search"])
    def get(self, request):
        prefix = request.GET.get("q", "").strip()
        limit = 10
        suggestions: list[dict] = []
        if prefix:
            from common.normalization import normalize_for_search

            normalized = normalize_for_search(prefix)
            for term in GlossaryTerm.objects.filter(normalized_term__startswith=normalized)[:limit]:
                suggestions.append({"type": "glossary", "term": term.term, "language": term.language})
            for op in published_opportunities().filter(search_text__contains=normalized)[:limit]:
                suggestions.append({"type": "opportunity", "id": str(op.pk), "title": op.original_title})
            for conf in published_conferences().filter(search_text__contains=normalized)[:limit]:
                suggestions.append({"type": "conference", "id": str(conf.pk), "title": conf.title_en or conf.title_fa})
        return Response({"results": suggestions[: limit * 2]})
