import uuid

from django.db import models

from common.choices import ContactStatus, CorrectionType, SubmissionStatus
from common.models import TimeStampedModel, UUIDModel


def generate_tracking_id() -> str:
    return uuid.uuid4().hex[:12].upper()


class OpportunitySuggestion(UUIDModel, TimeStampedModel):
    """A user-submitted opportunity. Never published without editorial review."""

    tracking_id = models.CharField(max_length=20, unique=True, default=generate_tracking_id, editable=False)
    submitted_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="opportunity_suggestions"
    )
    submitter_name = models.CharField(max_length=200, blank=True)
    submitter_email = models.EmailField(blank=True)

    title = models.CharField(max_length=400)
    original_title = models.CharField(max_length=400, blank=True)
    original_language = models.CharField(max_length=10, blank=True)
    localized_titles = models.JSONField(default=dict, blank=True)
    summary = models.TextField(blank=True)
    background = models.TextField(blank=True)
    problem_statement = models.TextField(blank=True)
    main_objective = models.TextField(blank=True)
    research_questions = models.JSONField(default=list, blank=True)
    expected_outputs = models.JSONField(default=list, blank=True)

    organization_names = models.JSONField(default=list, blank=True)
    organization_roles = models.JSONField(default=list, blank=True)
    country_codes = models.JSONField(default=list, blank=True)
    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.SET_NULL, related_name="suggestions"
    )
    discipline_names = models.JSONField(default=list, blank=True)
    keywords = models.JSONField(default=list, blank=True)

    applicant_types = models.JSONField(default=list, blank=True)
    academic_degrees = models.JSONField(default=list, blank=True)
    career_stages = models.JSONField(default=list, blank=True)
    geographic_restrictions = models.TextField(blank=True)

    support_types = models.JSONField(default=list, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    minimum_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    maximum_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    funding_notes = models.TextField(blank=True)

    opening_date = models.DateField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    deadline_notes = models.CharField(max_length=300, blank=True)

    official_url = models.URLField(blank=True)
    application_url = models.URLField(blank=True)
    required_documents = models.JSONField(default=list, blank=True)
    document_urls = models.JSONField(default=list, blank=True)
    evidence_url = models.URLField(blank=True)
    notes = models.TextField(blank=True)
    consent = models.BooleanField(default=False)

    status = models.CharField(
        max_length=30, choices=SubmissionStatus.choices, default=SubmissionStatus.RECEIVED, db_index=True
    )
    review_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="reviewed_suggestions"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    published_opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.SET_NULL, related_name="source_suggestions"
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"{self.tracking_id}: {self.title}"


class CorrectionRequest(UUIDModel, TimeStampedModel):
    tracking_id = models.CharField(max_length=20, unique=True, default=generate_tracking_id, editable=False)
    opportunity = models.ForeignKey(
        "opportunities.Opportunity", null=True, blank=True, on_delete=models.SET_NULL, related_name="corrections"
    )
    conference = models.ForeignKey(
        "conferences.Conference", null=True, blank=True, on_delete=models.SET_NULL, related_name="corrections"
    )
    submitted_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="correction_requests"
    )
    report_type = models.CharField(max_length=40, choices=CorrectionType.choices, db_index=True)
    field_name = models.CharField(max_length=120, blank=True)
    current_value = models.TextField(blank=True)
    suggested_value = models.TextField(blank=True)
    description = models.TextField(blank=True)
    evidence_url = models.URLField(blank=True)
    submitter_name = models.CharField(max_length=200, blank=True)
    submitter_email = models.EmailField(blank=True)
    status = models.CharField(
        max_length=30, choices=SubmissionStatus.choices, default=SubmissionStatus.RECEIVED, db_index=True
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    resolution = models.CharField(max_length=200, blank=True)
    resolution_reason = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="reviewed_corrections"
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "-created_at"])]

    def __str__(self):
        return f"{self.tracking_id}: {self.get_report_type_display()}"


class RecordSuggestionKind(models.TextChoices):
    RESEARCH_NEED = "research_need", "Research need"
    CONFERENCE = "conference", "Conference"
    SOURCE = "source", "Source"


class RecordSuggestion(UUIDModel, TimeStampedModel):
    """User-submitted suggestion for a research need, conference or source. Never published without review."""

    tracking_id = models.CharField(max_length=20, unique=True, default=generate_tracking_id, editable=False)
    submitted_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="record_suggestions"
    )
    submitter_name = models.CharField(max_length=200, blank=True)
    submitter_email = models.EmailField(blank=True)
    kind = models.CharField(max_length=30, choices=RecordSuggestionKind.choices, db_index=True)
    title = models.CharField(max_length=400)
    url = models.URLField(blank=True)
    description = models.TextField()
    details = models.TextField(blank=True)
    evidence_url = models.URLField(blank=True)
    consent = models.BooleanField(default=False)
    status = models.CharField(
        max_length=30, choices=SubmissionStatus.choices, default=SubmissionStatus.RECEIVED, db_index=True
    )
    review_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="reviewed_record_suggestions"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["kind", "status", "-created_at"])]

    def __str__(self):
        return f"{self.tracking_id}: {self.title}"


class ContactMessage(UUIDModel, TimeStampedModel):
    name = models.CharField(max_length=200)
    email = models.EmailField()
    subject = models.CharField(max_length=300)
    category = models.CharField(max_length=120, blank=True)
    message = models.TextField()
    consent = models.BooleanField(default=False)
    status = models.CharField(max_length=30, choices=ContactStatus.choices, default=ContactStatus.NEW, db_index=True)
    handled_by = models.ForeignKey(
        "auth.User", null=True, blank=True, on_delete=models.SET_NULL, related_name="handled_contacts"
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.subject} <{self.email}>"
