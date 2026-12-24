from datetime import date, datetime, time, timedelta
from types import SimpleNamespace

from django.db.models import Count
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiParameter, OpenApiTypes, extend_schema
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from common.choices import PublicationStatus
from workspace.ics import calendar_to_ics

from .filters import ConferenceFilter
from .models import Conference
from .serializers import ConferenceDetailSerializer, ConferenceListSerializer
from .services import deadline_events

ORDERING_ALLOWLIST = [
    "start_date", "end_date", "paper_deadline", "abstract_deadline",
    "registration_deadline", "created_at", "published_at", "title_en", "title_fa", "acronym",
]


def published_conferences():
    return (
        Conference.objects.filter(publication_status=PublicationStatus.PUBLISHED)
        .select_related("country", "primary_source")
        .prefetch_related("disciplines", "organizers", "sponsors", "sources", "indexings")
        .distinct()
    )


def _counts(queryset, field_name):
    rows = queryset.values(field_name).annotate(count=Count("id", distinct=True)).order_by("-count")
    return [{"value": row[field_name], "count": row["count"]} for row in rows if row[field_name] not in (None, "")]


def _relation_counts(queryset, value_field):
    rows = queryset.values(value_field).annotate(count=Count("id", distinct=True)).order_by("-count")
    return [{"value": row[value_field], "count": row["count"]} for row in rows if row[value_field] not in (None, "")]


def build_facets(queryset):
    return {
        "scope": _counts(queryset, "scope"),
        "attendance_mode": _counts(queryset, "attendance_mode"),
        "event_type": _counts(queryset, "event_type"),
        "country": _relation_counts(queryset, "country__iso_code"),
        "discipline": _relation_counts(queryset, "disciplines__name_fa"),
        "index": _relation_counts(queryset, "indexings__index_name"),
    }


class ConferenceViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = ConferenceFilter
    search_fields = ["title_fa", "title_en", "acronym", "city", "venue", "introduction_fa", "introduction_en", "search_text"]
    ordering_fields = ORDERING_ALLOWLIST
    ordering = ["start_date", "title_en"]

    def get_queryset(self):
        return published_conferences()

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ConferenceDetailSerializer
        return ConferenceListSerializer

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        queryset = self.filter_queryset(self.get_queryset())
        if isinstance(response.data, dict):
            response.data["facets"] = build_facets(queryset)
        return response

    @extend_schema(responses={(200, "text/calendar"): OpenApiTypes.STR}, tags=["conferences"])
    @action(detail=True, methods=["get"], url_path="ics")
    def ics(self, request, pk=None):
        conference = self.get_object()
        title = conference.title_en or conference.title_fa
        events = []
        for entry in deadline_events(conference):
            events.append(
                SimpleNamespace(
                    id=f"{conference.pk}-{entry['field']}",
                    start=entry["date"],
                    end=None,
                    title=f"{conference.acronym or title}: {entry['label']}",
                    description=f"{title} — {entry['label']}",
                )
            )
        from django.http import HttpResponse

        response = HttpResponse(calendar_to_ics(events, calendar_name=conference.acronym or title), content_type="text/calendar; charset=utf-8")
        response["Content-Disposition"] = f'inline; filename="conference-{conference.pk}.ics"'
        return response


class ConferenceFacetsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["conferences"])
    def get(self, request):
        filterset = ConferenceFilter(request.GET, queryset=published_conferences())
        if not filterset.is_valid():
            raise ValidationError(filterset.errors)
        return Response({"count": filterset.qs.count(), "facets": build_facets(filterset.qs)})


def _month_bounds(params):
    month = params.get("month", "").strip()
    if month:
        try:
            start_date = datetime.strptime(month, "%Y-%m").date().replace(day=1)
        except ValueError:
            raise ValidationError({"month": "Use the YYYY-MM format."})
        end_date = (start_date.replace(day=28) + timedelta(days=4)).replace(day=1)
        start = timezone.make_aware(datetime.combine(start_date, time.min))
        end = timezone.make_aware(datetime.combine(end_date, time.min))
        return start, end, month
    start_param, end_param = params.get("start", ""), params.get("end", "")
    try:
        start = timezone.make_aware(datetime.fromisoformat(start_param)) if start_param else None
        end = timezone.make_aware(datetime.fromisoformat(end_param)) if end_param else None
    except ValueError:
        raise ValidationError({"detail": "Use ISO-8601 dates for start and end."})
    if not start:
        now = timezone.now()
        start = timezone.make_aware(datetime.combine(now.date().replace(day=1), time.min))
    if not end:
        end = (start.replace(day=28) + timedelta(days=33)).replace(day=1)
        end = timezone.make_aware(datetime.combine(end.date(), time.min))
    return start, end, start.strftime("%Y-%m")


class ConferenceCalendarView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter("month", OpenApiTypes.STR, description="YYYY-MM; defaults to the current month"),
            OpenApiParameter("start", OpenApiTypes.DATETIME),
            OpenApiParameter("end", OpenApiTypes.DATETIME),
        ],
        responses=OpenApiTypes.OBJECT,
        tags=["conferences"],
    )
    def get(self, request):
        start, end, month = _month_bounds(request.GET)
        events = []
        for conference in published_conferences():
            title_fa, title_en = conference.title_fa, conference.title_en
            for entry in deadline_events(conference):
                if start <= entry["date"] < end:
                    events.append(
                        {
                            "conference_id": str(conference.pk),
                            "slug": conference.slug,
                            "acronym": conference.acronym,
                            "title_fa": title_fa,
                            "title_en": title_en,
                            "kind": entry["field"],
                            "label": entry["label"],
                            "date": entry["date"].isoformat(),
                            "url": f"/conferences/{conference.pk}/",
                        }
                    )
        events.sort(key=lambda item: item["date"])
        return Response(
            {
                "month": month,
                "start": start.isoformat(),
                "end": end.isoformat(),
                "count": len(events),
                "results": events,
            }
        )
