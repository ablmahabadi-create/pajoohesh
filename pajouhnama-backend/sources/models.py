from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models

from common.choices import AccessStatus, SourceStatus, TranslationType
from common.models import SearchableModel, TimeStampedModel


class Source(SearchableModel, TimeStampedModel):
    name = models.CharField(max_length=250, db_index=True)
    owner = models.CharField(max_length=250, blank=True)
    short_name = models.CharField(max_length=120, blank=True)
    country = models.ForeignKey("geography.Country", null=True, blank=True, on_delete=models.PROTECT, related_name="sources")
    language = models.CharField(max_length=10, blank=True)
    base_url = models.URLField(blank=True)
    listing_url = models.URLField(blank=True)
    data_category = models.CharField(max_length=120, blank=True)
    opportunity_types = models.JSONField(default=list, blank=True)
    amendment_url_pattern = models.CharField(max_length=500, blank=True)
    permitted_access_method = models.CharField(max_length=120, blank=True)
    license_status = models.CharField(max_length=120, blank=True)
    license_document = models.TextField(blank=True)
    usage_restrictions = models.TextField(blank=True)
    license_last_checked_at = models.DateTimeField(null=True, blank=True)
    coverage_status = models.CharField(max_length=120, blank=True)
    last_successful_check_at = models.DateTimeField(null=True, blank=True)
    last_failed_check_at = models.DateTimeField(null=True, blank=True)
    limitations = models.TextField(blank=True)
    description = models.TextField(blank=True)
    fallback_method = models.TextField(blank=True)
    monitoring_schedule = models.CharField(max_length=120, blank=True)
    internal_review_owner = models.CharField(max_length=200, blank=True)
    public_visibility = models.BooleanField(default=False, db_index=True)
    status = models.CharField(max_length=32, choices=SourceStatus.choices, default=SourceStatus.CANDIDATE, db_index=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    def get_search_source(self):
        return " ".join([self.name, self.short_name, self.owner, self.data_category, self.description])


class Document(TimeStampedModel):
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.UUIDField()
    content_object = GenericForeignKey("content_type", "object_id")
    name = models.CharField(max_length=250)
    document_type = models.CharField(max_length=60, blank=True)
    url = models.URLField(blank=True)
    language = models.CharField(max_length=10, blank=True)
    version = models.CharField(max_length=80, blank=True)
    document_format = models.CharField(max_length=40, blank=True)
    mandatory = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    page_number = models.PositiveIntegerField(null=True, blank=True)
    section_number = models.CharField(max_length=80, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    last_checked_at = models.DateTimeField(null=True, blank=True)
    availability_status = models.CharField(max_length=32, choices=AccessStatus.choices, default=AccessStatus.UNKNOWN)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class EvidenceItem(TimeStampedModel):
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.UUIDField()
    content_object = GenericForeignKey("content_type", "object_id")
    field_name = models.CharField(max_length=120, db_index=True)
    source = models.ForeignKey(Source, null=True, blank=True, on_delete=models.PROTECT, related_name="evidence_items")
    document = models.ForeignKey(Document, null=True, blank=True, on_delete=models.PROTECT, related_name="evidence_items")
    source_url = models.URLField(blank=True)
    page_number = models.PositiveIntegerField(null=True, blank=True)
    section_number = models.CharField(max_length=80, blank=True)
    checked_at = models.DateTimeField(null=True, blank=True)
    extraction_method = models.CharField(max_length=80, blank=True)
    verification_status = models.CharField(max_length=40, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["field_name", "created_at"]


class Translation(TimeStampedModel):
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.UUIDField()
    content_object = GenericForeignKey("content_type", "object_id")
    source_language = models.CharField(max_length=10)
    target_language = models.CharField(max_length=10)
    original_text = models.TextField()
    translated_text = models.TextField()
    translation_type = models.CharField(max_length=32, choices=TranslationType.choices, default=TranslationType.HUMAN)
    translation_status = models.CharField(max_length=40, blank=True)
    translator_type = models.CharField(max_length=40, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    review_status = models.CharField(max_length=40, blank=True)
    reviewer_reference = models.CharField(max_length=200, blank=True)
    limitations = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["content_type", "object_id", "source_language", "target_language", "original_text"],
                name="unique_translation_content_language_text",
            )
        ]
