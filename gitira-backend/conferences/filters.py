from datetime import timedelta

import django_filters as df
from django.db.models import Q
from django.utils import timezone

from common.choices import AttendanceMode, ConferenceEventType, ConferenceIndexName, ConferenceScope

from .models import Conference

COLLECTION_CHOICES = (
    ("all", "All conferences"),
    ("national", "National conferences"),
    ("international", "International conferences"),
    ("open_paper", "Accepting papers"),
    ("closing_soon", "Closing soon (14 days)"),
    ("upcoming", "Upcoming conferences"),
    ("archive", "Past / archive"),
)


class ConferenceFilter(df.FilterSet):
    collection = df.ChoiceFilter(choices=COLLECTION_CHOICES, method="filter_collection")
    scope = df.MultipleChoiceFilter(choices=ConferenceScope.choices)
    attendance_mode = df.MultipleChoiceFilter(choices=AttendanceMode.choices)
    event_type = df.MultipleChoiceFilter(choices=ConferenceEventType.choices)
    country = df.CharFilter(field_name="country__iso_code", lookup_expr="iexact")
    discipline = df.NumberFilter(field_name="disciplines__id")
    organization = df.NumberFilter(method="filter_organization")
    index = df.ChoiceFilter(field_name="indexings__index_name", choices=ConferenceIndexName.choices)
    verified_index = df.BooleanFilter(method="filter_verified_index")
    is_extended = df.BooleanFilter()
    accepting = df.CharFilter(method="filter_accepting")
    start_after = df.IsoDateTimeFilter(field_name="start_date", lookup_expr="gte")
    start_before = df.IsoDateTimeFilter(field_name="start_date", lookup_expr="lte")
    deadline_after = df.IsoDateTimeFilter(field_name="paper_deadline", lookup_expr="gte")
    deadline_before = df.IsoDateTimeFilter(field_name="paper_deadline", lookup_expr="lte")

    class Meta:
        model = Conference
        fields = []

    def filter_collection(self, queryset, name, value):
        now = timezone.now()
        if value == "national":
            return queryset.filter(scope=ConferenceScope.NATIONAL)
        if value == "international":
            return queryset.filter(scope=ConferenceScope.INTERNATIONAL)
        if value == "open_paper":
            return queryset.filter(self._paper_open_q(now))
        if value == "closing_soon":
            paper = queryset.filter(
                Q(paper_deadline__gte=now, paper_deadline__lte=now + timedelta(days=14))
                | Q(paper_deadline__isnull=True, abstract_deadline__gte=now, abstract_deadline__lte=now + timedelta(days=14))
            )
            return paper.filter(self._paper_open_q(now))
        if value == "upcoming":
            return queryset.filter(start_date__gte=now)
        if value == "archive":
            return queryset.filter(end_date__lt=now)
        return queryset

    def _paper_open_q(self, now):
        return Q(acceptance_start__isnull=True, paper_deadline__gte=now) | Q(
            acceptance_start__isnull=True, paper_deadline__isnull=True, abstract_deadline__gte=now
        ) | Q(
            acceptance_start__lte=now,
            paper_deadline__gte=now,
        ) | Q(
            acceptance_start__lte=now,
            paper_deadline__isnull=True,
            abstract_deadline__gte=now,
        ) | Q(
            acceptance_start__lte=now,
            paper_deadline__isnull=True,
            abstract_deadline__isnull=True,
        )

    def filter_accepting(self, queryset, name, value):
        if value in {"papers", "true", "1", "yes"}:
            return queryset.filter(self._paper_open_q(timezone.now()))
        if value in {"none", "false", "0"}:
            return queryset.exclude(self._paper_open_q(timezone.now()))
        return queryset

    def filter_organization(self, queryset, name, value):
        return queryset.filter(Q(organizers__id=value) | Q(sponsors__id=value)).distinct()

    def filter_verified_index(self, queryset, name, value):
        if value:
            return queryset.filter(indexings__verification_status="independently_verified").distinct()
        return queryset.exclude(indexings__verification_status="independently_verified").distinct()
