from django.http import HttpResponse
from django.db import transaction
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.clock import now as clock_now
from submissions.models import generate_tracking_id

from .ics import calendar_to_ics
from .data_transfer import (
    export_csv_archive,
    export_personal_data,
    import_legacy_atlas,
    import_workspace,
)
from .models import (
    AlertRule,
    CalendarEvent,
    ComparisonState,
    Folder,
    FolderItem,
    Notification,
    PersonalNote,
    PlannerTask,
    RecommendationFeedback,
    Reminder,
    SavedSearch,
    SearchHistory,
    UserConferenceState,
    UserOpportunityState,
    Watchlist,
)
from .serializers import (
    AlertRuleSerializer,
    CalendarEventSerializer,
    ComparisonStateSerializer,
    FolderItemSerializer,
    FolderSerializer,
    NotificationSerializer,
    PersonalNoteSerializer,
    PlannerTaskSerializer,
    RecommendationFeedbackSerializer,
    ReminderSerializer,
    SavedSearchSerializer,
    SearchHistorySerializer,
    UserConferenceStateSerializer,
    UserOpportunityStateSerializer,
    WatchlistSerializer,
    WorkspaceImportSerializer,
)


class OwnerModelViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SavedOpportunityViewSet(OwnerModelViewSet):
    queryset = UserOpportunityState.objects.select_related("opportunity")
    serializer_class = UserOpportunityStateSerializer

    def get_queryset(self):
        return super().get_queryset().filter(is_saved=True)

    def perform_create(self, serializer):
        state, _ = UserOpportunityState.objects.update_or_create(
            user=self.request.user,
            opportunity=serializer.validated_data["opportunity"],
            defaults={
                "is_saved": True,
                "saved_at": clock_now(),
                "personal_status": serializer.validated_data.get("personal_status", "saved"),
            },
        )
        serializer.instance = state


class SavedConferenceViewSet(OwnerModelViewSet):
    queryset = UserConferenceState.objects.select_related("conference")
    serializer_class = UserConferenceStateSerializer

    def get_queryset(self):
        return super().get_queryset().filter(is_saved=True)

    def perform_create(self, serializer):
        state, _ = UserConferenceState.objects.update_or_create(
            user=self.request.user,
            conference=serializer.validated_data["conference"],
            defaults={
                "is_saved": True,
                "saved_at": clock_now(),
                "personal_status": serializer.validated_data.get("personal_status", "saved"),
            },
        )
        serializer.instance = state


class FolderViewSet(OwnerModelViewSet):
    queryset = Folder.objects.all()
    serializer_class = FolderSerializer


class FolderItemViewSet(OwnerModelViewSet):
    queryset = FolderItem.objects.select_related("folder", "opportunity")
    serializer_class = FolderItemSerializer

    def get_queryset(self):
        return self.queryset.filter(folder__user=self.request.user)

    def perform_create(self, serializer):
        from rest_framework.exceptions import ValidationError

        if serializer.validated_data["folder"].user_id != self.request.user.id:
            raise ValidationError({"folder": "Invalid folder."})
        serializer.save()

    def perform_update(self, serializer):
        from rest_framework.exceptions import ValidationError

        folder = serializer.validated_data.get("folder", serializer.instance.folder)
        if folder.user_id != self.request.user.id:
            raise ValidationError({"folder": "Invalid folder."})
        serializer.save()


class PersonalNoteViewSet(OwnerModelViewSet):
    queryset = PersonalNote.objects.all()
    serializer_class = PersonalNoteSerializer


class PlannerTaskViewSet(OwnerModelViewSet):
    queryset = PlannerTask.objects.all()
    serializer_class = PlannerTaskSerializer


class CalendarEventViewSet(OwnerModelViewSet):
    queryset = CalendarEvent.objects.all()
    serializer_class = CalendarEventSerializer


class ReminderViewSet(OwnerModelViewSet):
    queryset = Reminder.objects.all()
    serializer_class = ReminderSerializer


class SavedSearchViewSet(OwnerModelViewSet):
    queryset = SavedSearch.objects.all()
    serializer_class = SavedSearchSerializer


class AlertRuleViewSet(OwnerModelViewSet):
    queryset = AlertRule.objects.all()
    serializer_class = AlertRuleSerializer


class WatchlistViewSet(OwnerModelViewSet):
    queryset = Watchlist.objects.all()
    serializer_class = WatchlistSerializer


class ComparisonStateViewSet(OwnerModelViewSet):
    queryset = ComparisonState.objects.all()
    serializer_class = ComparisonStateSerializer


class RecommendationFeedbackViewSet(OwnerModelViewSet):
    queryset = RecommendationFeedback.objects.all()
    serializer_class = RecommendationFeedbackSerializer


class NotificationViewSet(
    mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet
):
    queryset = Notification.objects.all()
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def update(self, request, *args, **kwargs):
        if set(request.data) - {"read_at"}:
            from rest_framework.exceptions import ValidationError

            raise ValidationError("Only read_at can be updated.")
        return super().update(request, *args, **kwargs)

    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request):
        updated = self.get_queryset().filter(read_at__isnull=True).update(read_at=clock_now())
        return Response({"updated": updated})


class SearchHistoryViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = SearchHistory.objects.all()
    serializer_class = SearchHistorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def delete(self, request, *args, **kwargs):
        return self.destroy_all(request)

    @action(detail=False, methods=["delete"], url_path="clear")
    def destroy_all(self, request):
        count, _ = self.get_queryset().delete()
        return Response({"deleted": count}, status=status.HTTP_200_OK)


class CalendarExportView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={(200, "text/calendar"): OpenApiTypes.STR}, tags=["workspace"])
    def get(self, request):
        events = CalendarEvent.objects.filter(user=request.user).order_by("start")
        ics = calendar_to_ics(events)
        response = HttpResponse(ics, content_type="text/calendar; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="pajouhnama-calendar.ics"'
        return response


class ExportDataView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["workspace"])
    def get(self, request):
        fmt = request.query_params.get("output", "json").lower()
        if fmt == "csv":
            response = HttpResponse(export_csv_archive(request.user), content_type="application/zip")
            response["Content-Disposition"] = 'attachment; filename="pajouhnama-export.zip"'
            return response
        if fmt == "ics":
            events = CalendarEvent.objects.filter(user=request.user).order_by("start")
            response = HttpResponse(calendar_to_ics(events), content_type="text/calendar; charset=utf-8")
            response["Content-Disposition"] = 'attachment; filename="pajouhnama-calendar.ics"'
            return response
        return Response(export_personal_data(request.user))


class ImportDataView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=WorkspaceImportSerializer, responses=OpenApiTypes.OBJECT, tags=["workspace"])
    def post(self, request):
        serializer = WorkspaceImportSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return Response(import_workspace(request.user, serializer.validated_data))


class LegacyImportView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["workspace"])
    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        if isinstance(body.get("data"), dict):
            legacy_data = body["data"]
            preview = bool(body.get("preview", True))
        else:
            legacy_data = body
            preview = request.query_params.get("preview", "true").lower() not in {"0", "false", "no"}
        return Response(import_legacy_atlas(request.user, legacy_data, preview=preview))


class DataDeletionRequestView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=OpenApiTypes.OBJECT, responses={202: OpenApiTypes.OBJECT}, tags=["workspace"])
    def post(self, request):
        from audit.models import AuditLog

        tracking = generate_tracking_id()
        AuditLog.objects.create(
            actor=request.user,
            action="data_deletion_request",
            target_type="user",
            target_id=str(request.user.pk),
            metadata={"tracking_id": tracking, "reason": str(request.data.get("reason", ""))[:500]},
        )
        return Response(
            {"tracking_id": tracking, "status": "received",
             "message": "Your data deletion request has been recorded for review."},
            status=status.HTTP_202_ACCEPTED,
        )
