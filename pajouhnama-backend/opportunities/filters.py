from django_filters import rest_framework as df
from django.db import connection

from common.choices import AcceptanceStatus, OpportunityType

from .models import EligibilityCondition, Opportunity

COLLECTION_CHOICES = (
    ("open", "Open Opportunities"),
    ("needs", "Research Needs"),
    ("conferences", "Scientific Conferences"),
    ("upcoming", "Upcoming Calls"),
    ("rolling", "Rolling Calls"),
    ("closed", "Closed Calls"),
    ("archived", "Archived Opportunities"),
    ("all", "All"),
)


class OpportunityFilter(df.FilterSet):
    collection_type = df.ChoiceFilter(choices=COLLECTION_CHOICES, method="filter_collection")
    opportunity_type = df.MultipleChoiceFilter(choices=OpportunityType.choices)
    discipline = df.NumberFilter(field_name="disciplines__id")
    main_discipline = df.NumberFilter(field_name="main_discipline__id")
    organization = df.NumberFilter(field_name="organizations__id")
    country = df.CharFilter(field_name="countries__iso_code", lookup_expr="iexact")
    program = df.UUIDFilter(field_name="program__id")
    source = df.NumberFilter(field_name="primary_source__id")
    acceptance_status = df.MultipleChoiceFilter(choices=AcceptanceStatus.choices)
    validity_status = df.CharFilter(field_name="validity_status")
    applicant_type = df.CharFilter(method="filter_applicant_type")
    career_stage = df.CharFilter(method="filter_career_stage")
    academic_degree = df.CharFilter(method="filter_academic_degree")
    support_type = df.CharFilter(method="filter_support_type")
    is_rolling = df.BooleanFilter()
    is_extended = df.BooleanFilter()
    has_amendment = df.BooleanFilter()
    co_funding_required = df.BooleanFilter()
    iran_participation_status = df.CharFilter()
    deadline_after = df.DateTimeFilter(field_name="next_required_deadline", lookup_expr="gte")
    deadline_before = df.DateTimeFilter(field_name="next_required_deadline", lookup_expr="lte")
    published_after = df.DateFilter(field_name="publication_date", lookup_expr="gte")
    published_before = df.DateFilter(field_name="publication_date", lookup_expr="lte")
    min_amount = df.NumberFilter(field_name="minimum_amount", lookup_expr="gte")
    max_amount = df.NumberFilter(field_name="maximum_amount", lookup_expr="lte")
    currency = df.CharFilter(field_name="currency", lookup_expr="iexact")

    class Meta:
        model = Opportunity
        fields = []

    def filter_collection(self, queryset, name, value):
        if value == "open":
            return queryset.filter(acceptance_status=AcceptanceStatus.OPEN, publication_status="published")
        if value == "upcoming":
            return queryset.filter(acceptance_status=AcceptanceStatus.UPCOMING)
        if value == "rolling":
            return queryset.filter(acceptance_status=AcceptanceStatus.ROLLING)
        if value == "closed":
            return queryset.filter(acceptance_status=AcceptanceStatus.CLOSED, is_archived=False)
        if value == "archived":
            return queryset.filter(is_archived=True)
        if value in {"needs", "conferences"}:
            return queryset.none()
        return queryset

    def filter_applicant_type(self, queryset, name, value):
        return self.filter_eligibility(queryset, "applicant_type", value)

    def filter_career_stage(self, queryset, name, value):
        return self.filter_eligibility(queryset, "career_stage", value)

    def filter_academic_degree(self, queryset, name, value):
        return self.filter_eligibility(queryset, "academic_degree", value)

    def filter_eligibility(self, queryset, criterion, value):
        if connection.features.supports_json_field_contains:
            return queryset.filter(eligibility_criteria__criterion_type=criterion, eligibility_criteria__value__allowed__contains=[value])
        conditions = EligibilityCondition.objects.filter(criterion_type=criterion, opportunity__in=queryset).values_list("opportunity_id", "value")
        identifiers = [identifier for identifier, data in conditions if isinstance(data, dict) and isinstance(data.get("allowed"), list) and value in data["allowed"]]
        return queryset.filter(pk__in=identifiers)

    def filter_support_type(self, queryset, name, value):
        if connection.features.supports_json_field_contains:
            return queryset.filter(support_types__contains=[value])
        identifiers = [identifier for identifier, values in queryset.values_list("pk", "support_types") if isinstance(values, list) and value in values]
        return queryset.filter(pk__in=identifiers)
