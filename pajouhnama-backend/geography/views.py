from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from .models import Country
from .serializers import CountrySerializer


class CountryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Country.objects.filter(is_active=True)
    serializer_class = CountrySerializer
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name_fa", "name_en", "iso_code", "iso3_code"]
    ordering_fields = ["name_en", "name_fa", "iso_code"]
    ordering = ["name_en"]
    pagination_class = None
