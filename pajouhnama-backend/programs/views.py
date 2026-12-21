from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from common.choices import PublicationStatus

from .models import FundedProject, ResearchProgram
from .serializers import FundedProjectSerializer, ResearchProgramSerializer


class ResearchProgramViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ResearchProgramSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["program_year", "main_discipline"]
    search_fields = ["name", "original_name", "short_name", "official_id"]
    ordering_fields = ["name", "program_year"]
    ordering = ["name"]

    def get_queryset(self):
        return (
            ResearchProgram.objects.filter(publication_status=PublicationStatus.PUBLISHED)
            .select_related("main_discipline", "parent_program")
            .prefetch_related(
                "sponsor_organizations",
                "rounds__topics",
                "topics",
            )
        )


class FundedProjectViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = FundedProjectSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["program", "country", "main_discipline"]
    search_fields = ["title", "original_title", "principal_investigator"]
    ordering = ["-start_date"]

    def get_queryset(self):
        return FundedProject.objects.filter(
            publication_status=PublicationStatus.PUBLISHED
        ).select_related("program", "organization", "country", "main_discipline")
