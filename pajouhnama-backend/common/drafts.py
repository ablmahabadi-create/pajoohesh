from django.db import transaction
from django.db.models.deletion import ProtectedError, RestrictedError
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .exceptions import Conflict
from .permissions import IsAdminRole


class DraftManagementMixin:
    """Serialize edits and restrict permanent removal to versioned drafts."""

    def get_permissions(self):
        if self.action == 'destroy':
            return [IsAdminRole()]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action in ('update', 'partial_update', 'destroy'):
            return qs.select_for_update()
        return qs

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        expected = request.headers.get('If-Match') or request.data.get('version')
        if str(expected).strip('"') != str(instance.version):
            raise Conflict()
        if instance.publication_status != 'draft' or instance.published_at:
            raise ValidationError({'publication_status': 'Only unpublished drafts can be deleted.'})
        try:
            count, _ = instance.delete()
            if count != 1:
                raise ValidationError({'detail': 'Remove dependent records first.'})
        except (ProtectedError, RestrictedError):
            raise ValidationError({'detail': 'This draft is still referenced.'})
        return Response(status=status.HTTP_204_NO_CONTENT)
