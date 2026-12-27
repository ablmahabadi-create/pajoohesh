import csv
from django.http import StreamingHttpResponse
from django.utils.dateparse import parse_datetime
from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from common.permissions import IsAdminRole
from .models import AuditLog
from .serializers import AuditLogSerializer

class Echo:
    def write(self, value): return value

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related("actor").order_by("-created_at")
    serializer_class = AuditLogSerializer
    permission_classes = [IsAdminRole]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["action", "target_type", "target_id", "actor", "method"]
    search_fields = ["path", "request_id", "target_id"]
    ordering = ["-created_at"]

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)
        for param, lookup in (("created_at__gte", "created_at__gte"), ("created_at__lte", "created_at__lte")):
            value = self.request.query_params.get(param)
            if value:
                dt = parse_datetime(value)
                if dt is None:
                    raise ValidationError({param: "Use an ISO 8601 datetime."})
                queryset = queryset.filter(**{lookup: dt})
        return queryset

    @action(detail=False, methods=["get"])
    def export(self, request):
        # Not named "format": DRF reserves that query parameter for URL format suffixes.
        fmt = request.query_params.get("export_format", request.query_params.get("fmt", "json")).lower()
        queryset = self.filter_queryset(self.get_queryset())
        if fmt == "json":
            response = Response(self.get_serializer(queryset, many=True).data)
            response["Content-Disposition"] = 'attachment; filename="audit_logs.json"'
            return response
        if fmt != "csv":
            raise ValidationError({"format": "Supported formats are csv and json."})
        writer = csv.writer(Echo())
        fields = ["id", "actor", "action", "target_type", "target_id", "method", "path", "created_at"]
        def rows():
            yield writer.writerow(fields)
            for row in queryset.iterator():
                yield writer.writerow([row.id, row.actor_id or "", row.action, row.target_type, row.target_id, row.method, row.path, row.created_at.isoformat()])
        response = StreamingHttpResponse(rows(), content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="audit_logs.csv"'
        return response
