import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.text import slugify

from common.choices import (
    AttendanceMode,
    ConferenceEventType,
    ConferenceIndexName,
    ConferenceScope,
    IndexVerificationStatus,
    PublicationStatus,
)
from common.models import PublishableModel, SearchableModel, TimeStampedModel, UUIDModel

# Deadline fields an editorial extension may target. Kept in one place so the
# extension service, serializer and tests all agree.
EXTENDABLE_DEADLINE_FIELDS = (
    "acceptance_start",
    "abstract_deadline",
    "paper_deadline",
    "result_announcement",
    "final_version_deadline",
    "early_registration_deadline",
    "registration_deadline",
)


class Conference(UUIDModel, PublishableModel, SearchableModel, TimeStampedModel):
    """A national or international scientific conference and its deadlines."""

    slug = models.SlugField(max_length=320, unique=True, blank=True)
    title_fa = models.CharField(max_length=500, db_index=True)
    title_en = models.CharField(max_length=500, blank=True, db_index=True)
    acronym = models.CharField(max_length=120, blank=True, db_index=True)
    round = models.CharField(max_length=80, blank=True, db_index=True)
    event_type = models.CharField(
        max_length=32, choices=ConferenceEventType.choices, default=ConferenceEventType.CONFERENCE, db_index=True
    )
    scope = models.CharField(
        max_length=32, choices=ConferenceScope.choices, default=ConferenceScope.NATIONAL, db_index=True
    )
    attendance_mode = models.CharField(
        max_length=32, choices=AttendanceMode.choices, default=AttendanceMode.IN_PERSON, db_index=True
    )

    poster_url = models.URLField(blank=True)
    introduction_fa = models.TextField(blank=True)
    introduction_en = models.TextField(blank=True)
    submission_conditions_fa = models.TextField(blank=True)
    submission_conditions_en = models.TextField(blank=True)

    country = models.ForeignKey(
        "geography.Country", null=True, blank=True, on_delete=models.PROTECT, related_name="conferences"
    )
    city = models.CharField(max_length=150, blank=True, db_index=True)
    venue = models.CharField(max_length=300, blank=True)

    organizers = models.ManyToManyField(
        "organizations.Organization", blank=True, related_name="organized_conferences"
    )
    sponsors = models.ManyToManyField(
        "organizations.Organization", blank=True, related_name="sponsored_conferences"
    )
    disciplines = models.ManyToManyField(
        "disciplines.Discipline", blank=True, related_name="conferences"
    )

    scientific_topics = models.JSONField(default=list, blank=True)
    languages = models.JSONField(default=list, blank=True)
    fees = models.JSONField(default=dict, blank=True)
    contact_information = models.JSONField(default=dict, blank=True)
    files = models.JSONField(default=list, blank=True)

    website_url = models.URLField(blank=True)
    registration_url = models.URLField(blank=True)
    paper_submission_url = models.URLField(blank=True)

    primary_source = models.ForeignKey(
        "sources.Source", null=True, blank=True, on_delete=models.PROTECT, related_name="primary_conferences"
    )
    sources = models.ManyToManyField("sources.Source", blank=True, related_name="conferences")

    # Independent timezone-aware dates. Paper acceptance, registration and the
    # event itself never derive from each other.
    acceptance_start = models.DateTimeField(null=True, blank=True, db_index=True)
    abstract_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    paper_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    result_announcement = models.DateTimeField(null=True, blank=True)
    final_version_deadline = models.DateTimeField(null=True, blank=True)
    early_registration_deadline = models.DateTimeField(null=True, blank=True)
    registration_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    start_date = models.DateTimeField(null=True, blank=True, db_index=True)
    end_date = models.DateTimeField(null=True, blank=True, db_index=True)
    is_extended = models.BooleanField(default=False, db_index=True)
    last_validated_at = models.DateTimeField(null=True, blank=True)

    review_status = models.CharField(max_length=60, blank=True)
    review_notes = models.TextField(blank=True)
    reviewer_reference = models.CharField(max_length=200, blank=True)
    last_reviewed_at = models.DateTimeField(null=True, blank=True)
    version = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["start_date", "title_en", "title_fa"]
        indexes = [
            models.Index(fields=["publication_status", "scope"]),
            models.Index(fields=["attendance_mode", "start_date"]),
            models.Index(fields=["paper_deadline"]),
        ]

    def __str__(self):
        return self.title_en or self.title_fa or self.acronym or str(self.id)

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.acronym or self.title_en or self.title_fa)[:280] or "conference"
            self.slug = f"{base}-{uuid.uuid4().hex[:8]}"
        super().save(*args, **kwargs)

    def get_search_source(self):
        parts = [
            self.title_fa,
            self.title_en,
            self.acronym,
            self.round,
            self.city,
            self.venue,
            self.introduction_fa,
            self.introduction_en,
            self.submission_conditions_fa,
            self.submission_conditions_en,
        ]
        for topic in self.scientific_topics or []:
            if isinstance(topic, dict):
                parts.extend(str(value) for value in topic.values())
            else:
                parts.append(str(topic))
        parts.extend(self.organizers.values_list("name", flat=True))
        parts.extend(self.sponsors.values_list("name", flat=True))
        parts.extend(self.disciplines.values_list("name_fa", flat=True))
        parts.extend(self.disciplines.values_list("name_en", flat=True))
        if self.country_id:
            parts.extend([self.country.name_fa, self.country.name_en, self.country.iso_code])
        return " ".join(part for part in parts if part)

    # -- independent statuses -------------------------------------------------
    def paper_acceptance_status(self, at=None) -> str:
        """Paper/abstract acceptance only; never tied to registration or event dates."""
        now = at or timezone.now()
        deadline = self.paper_deadline or self.abstract_deadline
        if self.acceptance_start and now < self.acceptance_start:
            return "upcoming"
        if deadline and now > deadline:
            return "closed"
        if self.acceptance_start or deadline:
            return "open"
        return "unknown"

    def registration_status(self, at=None) -> str:
        """Registration status only; never tied to paper acceptance."""
        now = at or timezone.now()
        if self.registration_deadline and now > self.registration_deadline:
            return "closed"
        if self.early_registration_deadline and now > self.early_registration_deadline:
            if self.registration_deadline:
                return "open"
        if self.registration_deadline or self.early_registration_deadline:
            return "open"
        return "unknown"

    def event_status(self, at=None) -> str:
        now = at or timezone.now()
        if not self.start_date:
            return "unknown"
        if now < self.start_date:
            return "upcoming"
        if self.end_date and now > self.end_date:
            return "finished"
        if not self.end_date and now > self.start_date:
            return "finished"
        return "ongoing"

    @property
    def verified_index_names(self) -> list[str]:
        return sorted(
            self.indexings.filter(verification_status=IndexVerificationStatus.INDEPENDENTLY_VERIFIED)
            .values_list("index_name", flat=True)
        )

    @property
    def claimed_index_names(self) -> list[str]:
        return sorted(
            self.indexings.filter(verification_status=IndexVerificationStatus.ORGANIZER_CLAIM)
            .values_list("index_name", flat=True)
        )


class ConferenceIndexing(TimeStampedModel):
    """Indexing claim vs independent verification for a conference.

    The platform never invents rankings or verified claims: an entry is either
    the organizer's claim (default) or an independently verified record with
    evidence.
    """

    conference = models.ForeignKey(Conference, on_delete=models.CASCADE, related_name="indexings")
    index_name = models.CharField(max_length=40, choices=ConferenceIndexName.choices, db_index=True)
    other_index_name = models.CharField(max_length=160, blank=True)
    verification_status = models.CharField(
        max_length=32,
        choices=IndexVerificationStatus.choices,
        default=IndexVerificationStatus.ORGANIZER_CLAIM,
        db_index=True,
    )
    evidence_url = models.URLField(blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="verified_indexings"
    )
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["index_name"]
        constraints = [
            models.UniqueConstraint(fields=["conference", "index_name"], name="unique_conference_index_name")
        ]

    def __str__(self):
        return f"{self.conference_id}: {self.index_name} ({self.verification_status})"

    @property
    def is_verified(self) -> bool:
        return self.verification_status == IndexVerificationStatus.INDEPENDENTLY_VERIFIED


class ConferenceDeadlineExtension(TimeStampedModel):
    """Immutable record of an extended deadline (with old and new values)."""

    conference = models.ForeignKey(Conference, on_delete=models.CASCADE, related_name="deadline_extensions")
    field_name = models.CharField(max_length=60, db_index=True)
    old_value = models.DateTimeField(null=True, blank=True)
    new_value = models.DateTimeField()
    reason = models.TextField(blank=True)
    extended_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="conference_extensions"
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.conference_id}: {self.field_name} -> {self.new_value}"


class ConferenceRevision(TimeStampedModel):
    """Proposed change to a conference, reviewed and published without mutating the live record."""

    STATUS_DRAFT = "draft"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"
    STATUS_PUBLISHED = "published"
    STATUS_SUPERSEDED = "superseded"
    STATUS_CHOICES = [
        (STATUS_DRAFT, "Draft"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
        (STATUS_PUBLISHED, "Published"),
        (STATUS_SUPERSEDED, "Superseded"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conference = models.ForeignKey(Conference, on_delete=models.CASCADE, related_name="revisions")
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_DRAFT, db_index=True)
    base_version = models.PositiveIntegerField(default=1)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_conference_revisions"
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="reviewed_conference_revisions"
    )
    review_notes = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["conference", "status"])]

    def __str__(self):
        return f"ConferenceRevision {self.id} of {self.conference_id} ({self.status})"


__all__ = [
    "EXTENDABLE_DEADLINE_FIELDS",
    "Conference",
    "ConferenceDeadlineExtension",
    "ConferenceIndexing",
    "ConferenceRevision",
    "PublicationStatus",
]
