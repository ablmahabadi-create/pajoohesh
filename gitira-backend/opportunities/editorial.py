from drf_spectacular.utils import OpenApiParameter, OpenApiTypes, extend_schema
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from common.choices import AcceptanceStatus
from common.editorial import EditorialRecords
from common.exceptions import Conflict
from common.permissions import IsEditor, IsReviewer

from .models import Opportunity, OpportunityRevision
from .serializers import (
    OpportunityDetailSerializer,
    OpportunityListSerializer,
    OpportunityRevisionSerializer,
    OpportunityWriteSerializer,
)
from .services import (
    apply_status_change,
    create_revision,
    publish_opportunity,
    publish_revision,
    review_revision,
)


class EditorialList(OpportunityListSerializer):
    class Meta(OpportunityListSerializer.Meta):
        fields = OpportunityListSerializer.Meta.fields + ['publication_status', 'review_status']


class EditorialOpportunityViewSet(
    EditorialRecords,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    write_serializer = OpportunityWriteSerializer
    queryset = Opportunity.objects.all().order_by("-created_at")
    permission_classes = [IsEditor]
    read_or_review_actions = {"list", "retrieve", "form_fields", "edit_data", "review", "review_revision"}

    def get_permissions(self):
        if self.action in self.read_or_review_actions or (self.action == "revisions" and self.request.method == "GET"):
            return [IsReviewer()]
        return super().get_permissions()

    def get_serializer_class(self):
        if self.action in {"create", "update", "partial_update"}:
            return OpportunityWriteSerializer
        if self.action == "retrieve":
            return OpportunityDetailSerializer
        return EditorialList

    def perform_update(self, serializer):
        instance = serializer.instance
        if instance.publication_status == "published":
            raise ValidationError({"publication_status": "Published records cannot be edited directly; withdraw them before editing."})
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
        opportunity = self.get_object()
        review_status = request.data.get("review_status", "reviewed")
        if review_status not in {"reviewed", "approved", "rejected", "needs_revision"}:
            raise ValidationError({"review_status": "Invalid review status."})
        opportunity.review_status = review_status
        opportunity.review_notes = request.data.get("review_notes", "")
        opportunity.reviewer_reference = str(request.user.pk)
        from common.clock import now

        opportunity.last_reviewed_at = now()
        opportunity.version = opportunity.version + 1
        opportunity.save(
            update_fields=[
                "review_status", "review_notes", "reviewer_reference", "last_reviewed_at",
                "version", "updated_at",
            ]
        )
        return Response(OpportunityListSerializer(opportunity).data)

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        opportunity = self.get_object()
        if opportunity.review_status not in {"reviewed", "approved"} or not opportunity.last_reviewed_at:
            raise ValidationError({"review_status": "A completed review is required before publication."})
        opportunity = publish_opportunity(opportunity, actor=request.user)
        return Response(OpportunityListSerializer(opportunity).data)

    @action(detail=True, methods=["post"])
    def suspend(self, request, pk=None):
        opportunity = apply_status_change(
            self.get_object(), AcceptanceStatus.SUSPENDED, actor=request.user, note=request.data.get("note", "")
        )
        return Response(OpportunityListSerializer(opportunity).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        opportunity = apply_status_change(
            self.get_object(), AcceptanceStatus.CANCELLED, actor=request.user, note=request.data.get("note", "")
        )
        return Response(OpportunityListSerializer(opportunity).data)

    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        opportunity = self.get_object()
        opportunity.is_archived = True
        opportunity.acceptance_status = AcceptanceStatus.CLOSED
        opportunity.is_actionable = False
        opportunity.version = opportunity.version + 1
        opportunity.save()
        return Response(OpportunityListSerializer(opportunity).data)

    @extend_schema(
        methods=["GET"],
        responses=OpportunityRevisionSerializer(many=True),
        tags=["editorial"],
    )
    @extend_schema(
        methods=["POST"],
        request=OpportunityRevisionSerializer,
        responses={201: OpportunityRevisionSerializer},
        tags=["editorial"],
    )
    @action(detail=True, methods=["get", "post"], url_path="revisions")
    def revisions(self, request, pk=None):
        opportunity = self.get_object()
        if request.method == "GET":
            revisions = opportunity.revisions.all()
            return Response(OpportunityRevisionSerializer(revisions, many=True).data)
        serializer = OpportunityRevisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        revision = create_revision(opportunity, serializer.validated_data.get("payload", {}), actor=request.user)
        return Response(OpportunityRevisionSerializer(revision).data, status=201)

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses=OpportunityRevisionSerializer,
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
        opportunity = self.get_object()
        revision = opportunity.revisions.filter(pk=revision_id).first()
        if revision is None:
            raise ValidationError({"revision_id": "Revision not found."})
        revision = review_revision(
            revision,
            request.data.get("review_status", "approved"),
            actor=request.user,
            notes=request.data.get("review_notes", ""),
        )
        return Response(OpportunityRevisionSerializer(revision).data)

    @extend_schema(
        request=OpenApiTypes.OBJECT,
        responses=OpportunityListSerializer,
        parameters=[OpenApiParameter("revision_id", OpenApiTypes.UUID, OpenApiParameter.PATH)],
        tags=["editorial"],
    )
    @action(
        detail=True,
        methods=["post"],
        url_path=r"revisions/(?P<revision_id>[^/.]+)/publish",
    )
    def publish_revision(self, request, pk=None, revision_id=None):
        opportunity = self.get_object()
        revision = opportunity.revisions.filter(pk=revision_id).first()
        if revision is None:
            raise ValidationError({"revision_id": "Revision not found."})
        opportunity = publish_revision(revision, actor=request.user)
        return Response(OpportunityListSerializer(opportunity).data)
