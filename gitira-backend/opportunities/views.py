from django.db.models import Count
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import filters, viewsets
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from common.choices import PublicationStatus

from .eligibility import EligibilityEngine
from .filters import OpportunityFilter
from .models import Opportunity
from .serializers import OpportunityDetailSerializer, OpportunityListSerializer

ORDERING_ALLOWLIST = [
    "publication_date", "created_at", "next_required_deadline",
    "minimum_amount", "maximum_amount", "original_title", "program_year",
]


class OpportunityViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = OpportunityFilter
    search_fields = ["original_title", "summary", "main_objective", "official_id", "internal_id"]
    ordering_fields = ORDERING_ALLOWLIST
    ordering = ["-publication_date", "-created_at"]

    def get_queryset(self):
        queryset = (
            Opportunity.objects.filter(publication_status=PublicationStatus.PUBLISHED)
            .select_related(
                "program", "main_discipline", "primary_source", "financial_information",
            )
            .prefetch_related(
                "keywords", "disciplines", "countries", "organizations",
                "date_events", "eligibility_criteria", "organization_links__organization",
                "country_links__country", "discipline_links__discipline",
                "evidence_items__source", "evidence_items__document", "amendment_records", "change_events",
            )
            .distinct()
        )
        return queryset

    def get_serializer_class(self):
        if self.action == "retrieve":
            return OpportunityDetailSerializer
        return OpportunityListSerializer

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        queryset = self.filter_queryset(self.get_queryset())
        if isinstance(response.data, dict):
            response.data["facets"] = _build_facets(queryset)
        return response


def _counts(queryset, field_name):
    rows = (
        queryset.values(field_name)
        .annotate(count=Count("id", distinct=True))
        .order_by("-count")
    )
    return [
        {"value": row[field_name], "count": row["count"]}
        for row in rows
        if row[field_name] not in (None, "")
    ]


def _relation_counts(queryset, related_field, value_field, distinct="id"):
    rows = (
        queryset.values(value_field)
        .annotate(count=Count(distinct, distinct=True))
        .order_by("-count")
    )
    return [
        {"value": row[value_field], "count": row["count"]}
        for row in rows
        if row[value_field] not in (None, "")
    ]


def _build_facets(queryset):
    return {
        "opportunity_type": _counts(queryset, "opportunity_type"),
        "acceptance_status": _counts(queryset, "acceptance_status"),
        "validity_status": _counts(queryset, "validity_status"),
        "record_type": _counts(queryset, "record_type"),
        "currency": _counts(queryset, "currency"),
        "discipline": _relation_counts(queryset, "disciplines", "disciplines__name_fa"),
        "country": _relation_counts(queryset, "countries", "countries__iso_code"),
        "organization": _relation_counts(queryset, "organizations", "organizations__name"),
    }


class OpportunityFacetsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["opportunities"])
    def get(self, request):
        queryset = OpportunityViewSet().get_queryset()
        filterset = OpportunityFilter(request.GET, queryset=queryset)
        if not filterset.is_valid():
            raise ValidationError(filterset.errors)
        queryset = filterset.qs
        total = queryset.count()
        return Response({"count": total, "facets": _build_facets(queryset)})


class EligibilityCheckSerializer(serializers.Serializer):
    opportunity_id = serializers.UUIDField()
    user_context = serializers.DictField(required=False)


class EligibilityCheckView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=EligibilityCheckSerializer, responses=OpenApiTypes.OBJECT, tags=["eligibility"])
    def post(self, request):
        serializer = EligibilityCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        opportunity_id = serializer.validated_data["opportunity_id"]
        opportunity = get_object_or_404(
            Opportunity, pk=opportunity_id, publication_status=PublicationStatus.PUBLISHED
        )
        payload = serializer.validated_data.get("user_context", {})
        if getattr(request.user, "is_authenticated", False) and hasattr(request.user, "profile"):
            payload = _merge_profile(request.user.profile, payload)
        engine = EligibilityEngine()
        return Response(engine.evaluate(opportunity, payload))

def _merge_profile(profile, payload):
    merged = dict(payload)
    defaults = {
        "applicant_type": profile.applicant_type,
        "academic_degree": profile.academic_degree,
        "career_stage": profile.career_stage,
        "residence_country": profile.residence_country.iso_code if profile.residence_country_id else "",
        "nationality": profile.nationality.iso_code if profile.nationality_id else "",
        "expertise": [profile.main_discipline.name_en] if profile.main_discipline_id else [],
        "institutional_application_capacity": profile.institutional_application_capacity,
        "international_collaboration": profile.international_collaboration,
        "languages": profile.languages,
    }
    for key, value in defaults.items():
        merged.setdefault(key, value)
    return merged
