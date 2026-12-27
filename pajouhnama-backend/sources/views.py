from rest_framework import filters, mixins, viewsets
from rest_framework.permissions import AllowAny

from common.editorial import EditorialForms
from django.db import transaction
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from common.choices import SourceStatus
from common.permissions import IsAdminRole, IsSourceManager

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
    EditorialForms,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Source.objects.all().order_by("name")
    serializer_class = SourceEditorialSerializer
    permission_classes = [IsSourceManager]

    @action(detail=True, methods=['delete'], permission_classes=[IsAdminRole])
    @transaction.atomic
    def candidate(self, request, pk=None):
        source = self.get_queryset().select_for_update().get(pk=self.get_object().pk)
        if source.public_visibility or source.status != SourceStatus.CANDIDATE:
            raise ValidationError({'status': 'Only private candidates can be deleted.'})
        for relation in source._meta.related_objects:
            if relation.related_model.objects.filter(**{relation.field.name: source}).exists():
                raise ValidationError({'source': 'This source is in use.'})
        source.delete()
        return Response(status=204)
