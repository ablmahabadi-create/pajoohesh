from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from common.choices import PublicationStatus

from .models import ResearchNeed
from .serializers import ResearchNeedSerializer


class ResearchNeedViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ResearchNeedSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = [
        "country", "organization", "main_discipline", "funding_status",
        "suitable_for_masters", "suitable_for_phd", "validity_status",
    ]
    search_fields = ["title", "original_title", "summary", "main_objective"]
    ordering_fields = ["publication_date", "deadline", "created_at"]
    ordering = ["-publication_date", "-created_at"]

    def get_queryset(self):
        return (
            ResearchNeed.objects.filter(publication_status=PublicationStatus.PUBLISHED)
            .select_related("organization", "country", "main_discipline")
        )
