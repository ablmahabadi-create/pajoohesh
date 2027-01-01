"""Shared form contract for authenticated editorial viewsets."""
from django.db import transaction
from django.db.models import Q
from django.db.models.deletion import ProtectedError, RestrictedError
from rest_framework import serializers
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .exceptions import Conflict
from .permissions import IsAdminRole


class EditorialForms:
    write_serializer = None

    def form_serializer(self, instance=None):
        factory = self.write_serializer or self.get_serializer_class()
        return factory(instance, context=self.get_serializer_context())

    @action(detail=False, methods=['get'], url_path='form-fields')
    def form_fields(self, request):
        fields = []
        for name, field in self.form_serializer().fields.items():
            if field.read_only or name == 'search_text':
                continue
            spec = dict(name=name, label=field.label, required=field.required,
                        nullable=field.allow_null, kind='text')
            if isinstance(field, serializers.ChoiceField):
                spec['choices'] = list(field.choices.items())
            elif isinstance(field, serializers.BooleanField):
                spec['choices'] = [(True, 'Yes'), (False, 'No')]
            elif isinstance(field, (serializers.JSONField, serializers.ManyRelatedField, serializers.ListField)):
                spec['kind'] = 'json'
            elif isinstance(field, serializers.DateField):
                spec['kind'] = 'date'
            elif isinstance(field, serializers.DateTimeField):
                spec['kind'] = 'iso'
            elif isinstance(field, serializers.PrimaryKeyRelatedField):
                spec['kind'] = 'id'
            elif isinstance(field, serializers.CharField) and not field.max_length:
                spec['kind'] = 'long'
            fields.append(spec)
        return Response(fields)

    @action(detail=True, methods=['get'], url_path='edit-data')
    def edit_data(self, request, pk=None):
        return Response(self.form_serializer(self.get_object()).data)


class EditorialRecords(EditorialForms):
    """Lock before checking the version, including revision and workflow actions."""
    def dispatch(self, request, *args, **kwargs):
        if request.method in ('POST', 'PUT', 'PATCH', 'DELETE'):
            with transaction.atomic():
                response = super().dispatch(request, *args, **kwargs)
                if response.status_code >= 400:
                    transaction.set_rollback(True)
                return response
        return super().dispatch(request, *args, **kwargs)

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.method in ('POST', 'PUT', 'PATCH', 'DELETE'):
            return qs.select_for_update()
        queue = self.request.query_params.get('queue')
        if queue == 'reviews':
            return qs.filter(publication_status__in=['draft', 'pending_review'])
        if queue == 'revisions':
            return qs.filter(revisions__status__in=['draft', 'approved']).distinct()
        if queue == 'all':
            return qs.filter(Q(publication_status__in=['draft', 'pending_review']) |
                             Q(revisions__status__in=['draft', 'approved'])).distinct()
        return qs

    def get_object(self):
        obj = super().get_object()
        expected = self.request.headers.get('If-Match')
        if expected is not None and expected.strip().strip('"') != str(obj.version):
            raise Conflict()
        return obj

    @action(detail=True, methods=['delete'], permission_classes=[IsAdminRole], url_path='draft')
    def delete_draft(self, request, pk=None):
        record = self.get_object()
        if not request.headers.get('If-Match'):
            raise ValidationError({'version': 'If-Match is required.'})
        if record.publication_status != 'draft' or record.published_at or record.revisions.exists():
            raise ValidationError({'publication_status': 'Only unpublished drafts without revisions can be deleted.'})
        try:
            record.delete()
        except (ProtectedError, RestrictedError):
            raise Conflict('This draft is referenced by another record.')
        return Response(status=204)
