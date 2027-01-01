from django.utils.dateparse import parse_datetime
from drf_spectacular.utils import OpenApiParameter, OpenApiTypes, extend_schema
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from common.editorial import EditorialForms, EditorialRecords
from common.exceptions import Conflict
from common.permissions import IsEditor, IsReviewer

from .models import Conference, ConferenceIndexing
from .serializers import (
    ConferenceDeadlineExtensionSerializer,
    ConferenceDetailSerializer,
    ConferenceIndexingSerializer,
    ConferenceListSerializer,
    ConferenceRevisionSerializer,
    ConferenceWriteSerializer,
)
from .services import (
    archive_conference,
    create_revision,
    extend_deadline,
    publish_conference,
    publish_revision,
    review_conference,
    review_revision,
    verify_indexing,
)


class EditorialList(ConferenceListSerializer):
    class Meta(ConferenceListSerializer.Meta):
        fields = ConferenceListSerializer.Meta.fields + ['publication_status', 'review_status']


class EditorialConferenceViewSet(
    EditorialRecords,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    write_serializer = ConferenceWriteSerializer
    queryset = Conference.objects.all().order_by("-created_at")
    permission_classes = [IsEditor]
    read_or_review_actions = {"list", "retrieve", "form_fields", "edit_data", "review", "review_revision"}

    def get_permissions(self):
        if self.action in self.read_or_review_actions or (self.action == "revisions" and self.request.method == "GET"):
            return [IsReviewer()]
        return super().get_permissions()

    def get_serializer_class(self):
        if self.action in {"create", "update", "partial_update"}:
            return ConferenceWriteSerializer
        if self.action == "retrieve":
            return ConferenceDetailSerializer
        return EditorialList

    def perform_update(self, serializer):
        instance = serializer.instance
        if instance.publication_status == "published":
            raise ValidationError(
                {"publication_status": "Published conferences cannot be edited directly; use a revision or archive first."}
            )
        expected = self.request.headers.get("If-Match") or self.request.data.get("version")
        if expected not in (None, ""):
            expected = str(expected).strip().strip('"')
            if expected.isdigit() and int(expected) != instance.version:
                raise Conflict()
        serializer.save(
            version=instance.version + 1,
            review_status="",
            review_notes="",
            reviewer_reference="",
            last_reviewed_at=None,
        )

    @action(detail=True, methods=["post"], permission_classes=[IsReviewer])
    def review(self, request, pk=None):
        conference = self.get_object()
        conference = review_conference(
            conference,
            request.data.get("review_status", "reviewed"),
            actor=request.user,
            notes=request.data.get("review_notes", ""),
        )
        return Response(ConferenceListSerializer(conference).data)

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        conference = publish_conference(self.get_object(), actor=request.user)
        return Response(ConferenceListSerializer(conference).data)

    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        conference = archive_conference(self.get_object(), actor=request.user)
        return Response(ConferenceListSerializer(conference).data)

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses=ConferenceDeadlineExtensionSerializer,
        tags=["editorial"],
    )
    @action(detail=True, methods=["post"], url_path="extend-deadline")
    def extend_deadline(self, request, pk=None):
        new_value = request.data.get("new_value")
        parsed = parse_datetime(new_value) if isinstance(new_value, str) else new_value
        if parsed is None:
            raise ValidationError({"new_value": "A valid ISO-8601 datetime is required."})
        entry = extend_deadline(
            self.get_object(),
            request.data.get("field_name", ""),
            parsed,
            actor=request.user,
            reason=request.data.get("reason", ""),
        )
        return Response(ConferenceDeadlineExtensionSerializer(entry).data, status=201)

    @extend_schema(
        methods=["GET"],
        responses=ConferenceRevisionSerializer(many=True),
        tags=["editorial"],
    )
    @extend_schema(
        methods=["POST"],
        request=ConferenceRevisionSerializer,
        responses={201: ConferenceRevisionSerializer},
        tags=["editorial"],
    )
    @action(detail=True, methods=["get", "post"], url_path="revisions")
    def revisions(self, request, pk=None):
        conference = self.get_object()
        if request.method == "GET":
            return Response(ConferenceRevisionSerializer(conference.revisions.all(), many=True).data)
        serializer = ConferenceRevisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        revision = create_revision(conference, serializer.validated_data.get("payload", {}), actor=request.user)
        return Response(ConferenceRevisionSerializer(revision).data, status=201)

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses=ConferenceRevisionSerializer,
        parameters=[OpenApiParameter("revision_id", OpenApiTypes.UUID, OpenApiParameter.PATH)],
        tags=["editorial"],
    )
    @action(
        detail=True,
        methods=["post"],
        url_path=r"revisions/(?P<revision_id>[^/.]+)/review",
        permission_classes=[IsReviewer],
    )
    def review_revision(self, request, pk=None, revision_id=None):
        conference = self.get_object()
        revision = conference.revisions.filter(pk=revision_id).first()
        if revision is None:
            raise ValidationError({"revision_id": "Revision not found."})
        revision = review_revision(
            revision,
            request.data.get("review_status", "approved"),
            actor=request.user,
            notes=request.data.get("review_notes", ""),
        )
        return Response(ConferenceRevisionSerializer(revision).data)

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses=ConferenceListSerializer,
        parameters=[OpenApiParameter("revision_id", OpenApiTypes.UUID, OpenApiParameter.PATH)],
        tags=["editorial"],
    )
    @action(detail=True, methods=["post"], url_path=r"revisions/(?P<revision_id>[^/.]+)/publish")
    def publish_revision(self, request, pk=None, revision_id=None):
        conference = self.get_object()
        revision = conference.revisions.filter(pk=revision_id).first()
        if revision is None:
            raise ValidationError({"revision_id": "Revision not found."})
        conference = publish_revision(revision, actor=request.user)
        return Response(ConferenceListSerializer(conference).data)


class EditorialConferenceIndexingViewSet(EditorialForms, viewsets.ModelViewSet):
    queryset = ConferenceIndexing.objects.select_related("conference")
    serializer_class = ConferenceIndexingSerializer
    permission_classes = [IsEditor]

    def get_permissions(self):
        if self.action in {"list", "retrieve", "form_fields", "verify"}:
            return [IsReviewer()]
        return super().get_permissions()

    def get_queryset(self):
        queryset = super().get_queryset()
        conference_id = self.request.query_params.get("conference")
        if conference_id:
            queryset = queryset.filter(conference_id=conference_id)
        return queryset

    def perform_create(self, serializer):
        indexing = serializer.save()
        if indexing.verification_status == "independently_verified":
            verify_indexing(
                indexing,
                "independently_verified",
                actor=self.request.user,
                evidence_url=indexing.evidence_url,
                notes=indexing.notes,
            )

    @action(detail=True, methods=["post"], permission_classes=[IsReviewer])
    def verify(self, request, pk=None):
        indexing = self.get_object()
        indexing = verify_indexing(
            indexing,
            request.data.get("verification_status", "independently_verified"),
            actor=request.user,
            evidence_url=request.data.get("evidence_url", ""),
            notes=request.data.get("notes", ""),
        )
        return Response(ConferenceIndexingSerializer(indexing).data)
