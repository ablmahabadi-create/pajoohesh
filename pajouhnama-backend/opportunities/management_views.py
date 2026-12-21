"""Management batch import endpoints for opportunities (spec §28)."""

from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from audit.models import ImportBatch
from common.permissions import IsEditor

from .management_import import parse_csv, parse_json, rollback_import_batch, run_import


class ManagementImportView(APIView):
    permission_classes = [IsEditor]

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses=OpenApiTypes.OBJECT,
        tags=["editorial"],
        summary="Preview or apply a batch import of opportunities (CSV or JSON).",
    )
    def post(self, request):
        dataset = request.data.get("dataset", "opportunities")
        if dataset != "opportunities":
            return Response(
                {"error": {"code": "VALIDATION_ERROR", "message": "Unsupported dataset."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        source_format = str(request.data.get("format", "json")).lower()
        preview = bool(request.data.get("preview", True))

        if "rows" in request.data:
            rows = request.data.get("rows")
            if not isinstance(rows, list):
                return Response(
                    {"error": {"code": "VALIDATION_ERROR", "message": "'rows' must be a list."}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            content = request.data.get("content", "")
            if not isinstance(content, str):
                return Response(
                    {"error": {"code": "VALIDATION_ERROR", "message": "'content' must be a string."}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            try:
                if source_format == "csv":
                    rows = parse_csv(content)
                elif source_format == "json":
                    rows = parse_json(content)
                else:
                    return Response(
                        {"error": {"code": "VALIDATION_ERROR", "message": "Unsupported format."}},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            except (ValueError, Exception) as exc:  # noqa: BLE001 - report parse failures
                return Response(
                    {"error": {"code": "VALIDATION_ERROR", "message": f"Could not parse content: {exc}"}},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        result = run_import(request.user, rows, source_format=source_format, preview=preview)
        http_status = status.HTTP_200_OK if result.get("ok") else status.HTTP_400_BAD_REQUEST
        if preview:
            http_status = status.HTTP_200_OK if result.get("ok") else status.HTTP_400_BAD_REQUEST
        return Response(result, status=http_status)


class ManagementImportBatchListView(APIView):
    permission_classes = [IsEditor]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["editorial"])
    def get(self, request):
        batches = ImportBatch.objects.filter(dataset="opportunities").order_by("-created_at")[:100]
        return Response(
            {
                "results": [
                    {
                        "id": str(batch.id),
                        "status": batch.status,
                        "source_format": batch.source_format,
                        "total_rows": batch.total_rows,
                        "created_rows": batch.created_rows,
                        "updated_rows": batch.updated_rows,
                        "error_rows": batch.error_rows,
                        "created_at": batch.created_at,
                        "applied_at": batch.applied_at,
                        "rolled_back_at": batch.rolled_back_at,
                    }
                    for batch in batches
                ]
            }
        )


class ManagementImportRollbackView(APIView):
    permission_classes = [IsEditor]

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["editorial"])
    def post(self, request, batch_id):
        try:
            result = rollback_import_batch(batch_id, actor=request.user)
        except ImportBatch.DoesNotExist:
            return Response(
                {"error": {"code": "NOT_FOUND", "message": "Import batch not found."}},
                status=status.HTTP_404_NOT_FOUND,
            )
        except ValueError as exc:
            return Response(
                {"error": {"code": "VALIDATION_ERROR", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(result)
