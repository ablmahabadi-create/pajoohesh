from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from .models import Discipline
from .serializers import DisciplineSerializer


class DisciplineViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Discipline.objects.filter(is_active=True).select_related("parent")
    serializer_class = DisciplineSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["parent", "classification_system"]
    search_fields = ["name_fa", "name_en", "code"]
    ordering_fields = ["code", "name_en", "name_fa"]
    ordering = ["code"]
    pagination_class = None
