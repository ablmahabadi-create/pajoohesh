from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from common.choices import SubmissionStatus
from common.clock import now as clock_now
from common.permissions import IsReviewer
from common.throttling import SubmissionScopedThrottle

from .models import ContactMessage, CorrectionRequest, OpportunitySuggestion, RecordSuggestion
from .serializers import (
    ContactMessageSerializer,
    CorrectionRequestSerializer,
    CorrectionStatusSerializer,
    OpportunitySuggestionSerializer,
    RecordSuggestionSerializer,
    RecordSuggestionStatusSerializer,
    SuggestionStatusSerializer,
)


class OpportunitySuggestionViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = OpportunitySuggestion.objects.all()
    serializer_class = OpportunitySuggestionSerializer
    permission_classes = [AllowAny]
    throttle_classes = [SubmissionScopedThrottle]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(submitted_by=user)


class SuggestionTrackingView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=SuggestionStatusSerializer, tags=["submissions"])
    def get(self, request, tracking_id):
        suggestion = OpportunitySuggestion.objects.filter(tracking_id=tracking_id).first()
        if not suggestion:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(SuggestionStatusSerializer(suggestion).data)


class CorrectionRequestViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = CorrectionRequest.objects.all()
    serializer_class = CorrectionRequestSerializer
    permission_classes = [AllowAny]
    throttle_classes = [SubmissionScopedThrottle]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(submitted_by=user)


class CorrectionTrackingView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=CorrectionStatusSerializer, tags=["submissions"])
    def get(self, request, tracking_id):
        correction = CorrectionRequest.objects.filter(tracking_id=tracking_id).first()
        if not correction:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(CorrectionStatusSerializer(correction).data)


class RecordSuggestionViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = RecordSuggestion.objects.all()
    serializer_class = RecordSuggestionSerializer
    permission_classes = [AllowAny]
    throttle_classes = [SubmissionScopedThrottle]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(submitted_by=user)


class RecordSuggestionTrackingView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=RecordSuggestionStatusSerializer, tags=["submissions"])
    def get(self, request, tracking_id):
        suggestion = RecordSuggestion.objects.filter(tracking_id=tracking_id).first()
        if not suggestion:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return Response(RecordSuggestionStatusSerializer(suggestion).data)


class ContactMessageViewSet(mixins.CreateModelMixin, viewsets.GenericViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]
    throttle_classes = [SubmissionScopedThrottle]


class EditorialSubmissionViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Editorial review of user-submitted opportunities. Requires a reviewer role."""

    queryset = OpportunitySuggestion.objects.order_by("-created_at")
    serializer_class = OpportunitySuggestionSerializer
    permission_classes = [IsReviewer]

    def _transition(self, request, new_status, note=""):
        suggestion = self.get_object()
        suggestion.status = new_status
        if note:
            suggestion.review_notes = note
        suggestion.reviewed_by = request.user
        suggestion.reviewed_at = clock_now()
        suggestion.save(
            update_fields=["status", "review_notes", "reviewed_by", "reviewed_at", "updated_at"]
        )
        return Response(SuggestionStatusSerializer(suggestion).data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._transition(request, SubmissionStatus.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self._transition(request, SubmissionStatus.REJECTED, request.data.get("reason", ""))


class EditorialRecordSuggestionViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = RecordSuggestion.objects.order_by("-created_at")
    serializer_class = RecordSuggestionSerializer
    permission_classes = [IsReviewer]

    def _transition(self, request, new_status, note=""):
        suggestion = self.get_object()
        suggestion.status = new_status
        if note:
            suggestion.review_notes = note
        suggestion.reviewed_by = request.user
        suggestion.reviewed_at = clock_now()
        suggestion.save(
            update_fields=["status", "review_notes", "reviewed_by", "reviewed_at", "updated_at"]
        )
        return Response(RecordSuggestionStatusSerializer(suggestion).data)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        return self._transition(request, SubmissionStatus.APPROVED)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        return self._transition(request, SubmissionStatus.REJECTED, request.data.get("reason", ""))


class EditorialCorrectionViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    queryset = CorrectionRequest.objects.order_by("-created_at")
    serializer_class = CorrectionRequestSerializer
    permission_classes = [IsReviewer]

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        correction = self.get_object()
        correction.status = request.data.get("status", SubmissionStatus.APPROVED)
        correction.resolution = request.data.get("resolution", "")
        correction.resolution_reason = request.data.get("resolution_reason", "")
        correction.reviewed_by = request.user
        correction.reviewed_at = clock_now()
        correction.save(
            update_fields=[
                "status", "resolution", "resolution_reason", "reviewed_by", "reviewed_at", "updated_at",
            ]
        )
        return Response(CorrectionStatusSerializer(correction).data)
