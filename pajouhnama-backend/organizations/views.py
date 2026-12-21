from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from .models import Organization
from .serializers import OrganizationSerializer


class OrganizationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrganizationSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["country", "organization_type", "information_validity_status"]
    search_fields = ["name", "name_fa", "name_en", "original_name", "short_name"]
    ordering_fields = ["name", "last_updated_at"]
    ordering = ["name"]

    def get_queryset(self):
        return (
            Organization.objects.select_related("country")
            .prefetch_related("role_assignments", "research_fields")
        )
