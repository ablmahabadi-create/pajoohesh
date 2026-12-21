from rest_framework import filters, mixins, viewsets
from rest_framework.permissions import AllowAny

from common.permissions import IsSourceManager

from .models import Source
from .serializers import SourceEditorialSerializer, SourcePublicSerializer


class SourceViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SourcePublicSerializer
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "short_name", "data_category"]
    ordering = ["name"]

    def get_queryset(self):
        return Source.objects.filter(public_visibility=True).select_related("country")


class EditorialSourceViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Source.objects.all().order_by("name")
    serializer_class = SourceEditorialSerializer
    permission_classes = [IsSourceManager]
