import uuid

from django.conf import settings
from django.contrib.contenttypes.fields import GenericRelation
from django.db import models
from django.utils import timezone

from common.choices import (
    AcceptanceStatus,
    AccessStatus,
    AcademicDegree,
    ApplicantType,
    CareerStage,
    DateEventType,
    DatePrecision,
    DeduplicationStatus,
    EligibilityResult,
    GeographyRole,
    OpportunityType,
    OrganizationRole,
    PublicationStatus,
    RecordType,
    SupportType,
    ValidityStatus,
)
from common.models import PublishableModel, SearchableModel, TimeStampedModel, UUIDModel


class Opportunity(UUIDModel, PublishableModel, SearchableModel, TimeStampedModel):
    slug = models.SlugField(max_length=300, unique=True)
    internal_id = models.CharField(max_length=80, unique=True, db_index=True)
    official_id = models.CharField(max_length=200, blank=True, db_index=True)
    source_record_id = models.CharField(max_length=200, blank=True)
    reference_code = models.CharField(max_length=200, blank=True)
    record_type = models.CharField(max_length=32, choices=RecordType.choices, default=RecordType.OPPORTUNITY)
    opportunity_type = models.CharField(max_length=60, choices=OpportunityType.choices, db_index=True)
    program = models.ForeignKey(
        "programs.ResearchProgram", null=True, blank=True, on_delete=models.PROTECT, related_name="opportunities"
    )
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="children")
    program_name = models.CharField(max_length=300, blank=True, db_index=True)
    program_round = models.CharField(max_length=120, blank=True)
    program_year = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    call_code = models.CharField(max_length=120, blank=True, db_index=True)
    topic_code = models.CharField(max_length=120, blank=True, db_index=True)
    previous_round_ids = models.JSONField(default=list, blank=True)
    next_round_ids = models.JSONField(default=list, blank=True)
    related_opportunity_ids = models.JSONField(default=list, blank=True)
    alternative_identifiers = models.JSONField(default=dict, blank=True)
    canonical_record = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="canonical_variants"
    )

    original_title = models.CharField(max_length=500, db_index=True)
    original_language = models.CharField(max_length=10, default="en", db_index=True)
    localized_titles = models.JSONField(default=dict, blank=True)
    alternative_titles = models.JSONField(default=list, blank=True)
    short_title = models.CharField(max_length=250, blank=True)
    localized_summaries = models.JSONField(default=dict, blank=True)
    original_source_url = models.URLField(blank=True)
    localized_descriptions = models.JSONField(default=dict, blank=True)
    translation_type = models.CharField(max_length=40, blank=True)
    translation_status = models.CharField(max_length=40, blank=True)
    translation_reviewed_at = models.DateTimeField(null=True, blank=True)
    available_languages = models.JSONField(default=list, blank=True)
    content_limitations = models.TextField(blank=True)

    summary = models.TextField(blank=True)
    background = models.TextField(blank=True)
    problem_statement = models.TextField(blank=True)
    research_need = models.TextField(blank=True)
    main_objective = models.TextField(blank=True)
    secondary_objectives = models.JSONField(default=list, blank=True)
    research_questions = models.JSONField(default=list, blank=True)
    expected_outputs = models.JSONField(default=list, blank=True)
    expected_outcomes = models.JSONField(default=list, blank=True)
    deliverables = models.JSONField(default=list, blank=True)
    expected_impact = models.TextField(blank=True)
    scope = models.TextField(blank=True)
    excluded_topics = models.JSONField(default=list, blank=True)
    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.PROTECT, related_name="main_opportunities"
    )
    research_type = models.CharField(max_length=120, blank=True)
    methodology = models.TextField(blank=True)
    technology_readiness_level = models.CharField(max_length=40, blank=True)
    classification_codes = models.JSONField(default=list, blank=True)

    local_host_required = models.BooleanField(default=False)
    physical_presence_required = models.BooleanField(default=False)
    remote_participation_allowed = models.BooleanField(default=False)
    international_participation_allowed = models.BooleanField(default=False)
    iran_participation_status = models.CharField(max_length=40, blank=True)
    iran_execution_status = models.CharField(max_length=40, blank=True)
    payment_geography_status = models.CharField(max_length=40, blank=True)
    geographic_restrictions = models.TextField(blank=True)
    geographic_notes = models.TextField(blank=True)

    eligibility_conditions = models.JSONField(default=list, blank=True)
    eligibility_exceptions = models.JSONField(default=list, blank=True)
    eligibility_evidence = models.JSONField(default=list, blank=True)
    unknown_eligibility_items = models.JSONField(default=list, blank=True)

    support_types = models.JSONField(default=list, blank=True)
    funding_mechanism = models.CharField(max_length=120, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    original_currency_label = models.CharField(max_length=80, blank=True)
    minimum_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    maximum_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    fixed_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    per_project_minimum = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    per_project_maximum = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    total_program_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    annual_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    multi_year_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    amount_basis = models.CharField(max_length=120, blank=True)
    funding_duration = models.CharField(max_length=120, blank=True)
    number_of_awards = models.PositiveIntegerField(null=True, blank=True)
    co_funding_required = models.BooleanField(null=True, blank=True)
    co_funding_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    co_funding_percentage = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    indirect_costs_allowed = models.BooleanField(null=True, blank=True)
    indirect_cost_rate = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    eligible_costs = models.JSONField(default=list, blank=True)
    ineligible_costs = models.JSONField(default=list, blank=True)
    non_financial_support = models.TextField(blank=True)
    payment_method = models.CharField(max_length=120, blank=True)
    disbursement_schedule = models.TextField(blank=True)
    payment_restrictions = models.TextField(blank=True)
    financial_notes = models.TextField(blank=True)
    funding_evidence = models.JSONField(default=list, blank=True)

    original_publication_date = models.DateField(null=True, blank=True)
    publication_date = models.DateField(null=True, blank=True, db_index=True)
    first_seen_at = models.DateTimeField(default=timezone.now)
    last_updated_at = models.DateTimeField(auto_now=True)
    last_reviewed_at = models.DateTimeField(null=True, blank=True)
    opening_date = models.DateField(null=True, blank=True)
    reopening_date = models.DateField(null=True, blank=True)
    registration_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    pre_registration_deadline = models.DateTimeField(null=True, blank=True)
    expression_of_interest_deadline = models.DateTimeField(null=True, blank=True)
    short_proposal_deadline = models.DateTimeField(null=True, blank=True)
    full_proposal_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    final_submission_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    next_required_deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    previous_deadlines = models.JSONField(default=list, blank=True)
    extension_date = models.DateField(null=True, blank=True)
    evaluation_date = models.DateField(null=True, blank=True)
    interview_date = models.DateField(null=True, blank=True)
    result_announcement_date = models.DateField(null=True, blank=True)
    project_start_date = models.DateField(null=True, blank=True)
    project_end_date = models.DateField(null=True, blank=True)
    project_duration = models.PositiveIntegerField(null=True, blank=True)
    project_duration_unit = models.CharField(max_length=40, blank=True)
    original_timezone = models.CharField(max_length=60, blank=True)
    original_calendar = models.CharField(max_length=40, blank=True)
    date_precision = models.CharField(max_length=32, choices=DatePrecision.choices, default=DatePrecision.UNKNOWN)
    rolling_acceptance = models.BooleanField(default=False)
    mandatory_pre_registration = models.BooleanField(null=True, blank=True)

    official_announcement_url = models.URLField(blank=True)
    official_program_url = models.URLField(blank=True)
    application_url = models.URLField(blank=True)
    registration_url = models.URLField(blank=True)
    guidelines_url = models.URLField(blank=True)
    application_form_url = models.URLField(blank=True)
    amendments = models.JSONField(default=list, blank=True)
    document_list = models.JSONField(default=list, blank=True)
    required_documents = models.JSONField(default=list, blank=True)
    optional_documents = models.JSONField(default=list, blank=True)
    annexes = models.JSONField(default=list, blank=True)
    faq_url = models.URLField(blank=True)
    submission_platform = models.CharField(max_length=200, blank=True)
    accepted_proposal_languages = models.JSONField(default=list, blank=True)
    submission_instructions = models.TextField(blank=True)
    application_steps = models.JSONField(default=list, blank=True)
    evaluation_process = models.TextField(blank=True)
    public_contact_information = models.JSONField(default=dict, blank=True)

    primary_source = models.ForeignKey(
        "sources.Source", null=True, blank=True, on_delete=models.PROTECT, related_name="primary_opportunities"
    )
    supporting_sources = models.ManyToManyField("sources.Source", blank=True, related_name="supported_opportunities")
    source_owner = models.CharField(max_length=250, blank=True)
    original_publisher = models.CharField(max_length=250, blank=True)
    source_access_status = models.CharField(
        max_length=32, choices=AccessStatus.choices, default=AccessStatus.UNKNOWN, db_index=True
    )
    last_successful_check_at = models.DateTimeField(null=True, blank=True)
    last_failed_check_at = models.DateTimeField(null=True, blank=True)
    review_status = models.CharField(max_length=60, blank=True)
    review_notes = models.TextField(blank=True)
    reviewer_reference = models.CharField(max_length=200, blank=True)
    data_provenance = models.JSONField(default=dict, blank=True)
    conflicting_values = models.JSONField(default=dict, blank=True)
    unverified_fields = models.JSONField(default=list, blank=True)
    rights_status = models.CharField(max_length=80, blank=True)
    licensing_notes = models.TextField(blank=True)

    acceptance_status = models.CharField(
        max_length=32, choices=AcceptanceStatus.choices, default=AcceptanceStatus.UPCOMING, db_index=True
    )
    validity_status = models.CharField(
        max_length=32, choices=ValidityStatus.choices, default=ValidityStatus.UNKNOWN, db_index=True
    )
    is_extended = models.BooleanField(default=False)
    has_amendment = models.BooleanField(default=False)
    is_rolling = models.BooleanField(default=False)
    is_archived = models.BooleanField(default=False)
    is_cancelled = models.BooleanField(default=False)
    is_suspended = models.BooleanField(default=False)
    is_actionable = models.BooleanField(default=True, db_index=True)
    version = models.PositiveIntegerField(default=1)

    organizations = models.ManyToManyField(
        "organizations.Organization", through="OpportunityOrganization", related_name="opportunities"
    )
    countries = models.ManyToManyField("geography.Country", through="OpportunityCountry", related_name="opportunities")
    disciplines = models.ManyToManyField(
        "disciplines.Discipline", through="OpportunityDiscipline", related_name="opportunities"
    )
    related_programs = models.ManyToManyField(
        "programs.ResearchProgram", blank=True, related_name="related_opportunities"
    )
    documents = GenericRelation("sources.Document", related_query_name="opportunity")
    evidence_items = GenericRelation("sources.EvidenceItem", related_query_name="opportunity")
    translations = GenericRelation("sources.Translation", related_query_name="opportunity")

    class Meta:
        ordering = ["-publication_date", "-created_at"]
        indexes = [
            models.Index(fields=["acceptance_status", "publication_status"]),
            models.Index(fields=["opportunity_type", "acceptance_status"]),
            models.Index(fields=["next_required_deadline"]),
            models.Index(fields=["search_text"]),
        ]

    def __str__(self):
        return self.original_title

    def get_search_source(self):
        parts = [
            self.internal_id,
            self.official_id,
            self.source_record_id,
            self.reference_code,
            self.program_name,
            self.call_code,
            self.topic_code,
            self.original_title,
            self.short_title,
            self.summary,
            self.background,
            self.problem_statement,
            self.research_need,
            self.main_objective,
            self.scope,
            " ".join(self.alternative_titles),
            " ".join(str(value) for value in self.localized_titles.values()),
            " ".join(str(value) for value in self.localized_summaries.values()),
            " ".join(self.classification_codes),
        ]
        parts.extend(self.organizations.values_list("name", flat=True))
        parts.extend(self.countries.values_list("name_en", flat=True))
        parts.extend(self.countries.values_list("name_fa", flat=True))
        parts.extend(self.disciplines.values_list("name_en", flat=True))
        parts.extend(self.disciplines.values_list("name_fa", flat=True))
        parts.extend(self.keywords.values_list("keyword", flat=True))
        return " ".join(part for part in parts if part)

    def save(self, *args, **kwargs):
        if self.acceptance_status in {AcceptanceStatus.CANCELLED, AcceptanceStatus.CLOSED, AcceptanceStatus.SUSPENDED}:
            self.is_actionable = False
        if self.acceptance_status == AcceptanceStatus.ROLLING:
            self.is_rolling = True
        super().save(*args, **kwargs)


class OpportunitySubtype(models.Model):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="subtypes")
    subtype = models.CharField(max_length=120, db_index=True)

    class Meta:
        unique_together = [("opportunity", "subtype")]


class OpportunityKeyword(models.Model):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="keywords")
    keyword = models.CharField(max_length=200, db_index=True)
    normalized_keyword = models.CharField(max_length=200, db_index=True)
    language = models.CharField(max_length=10, default="en")

    class Meta:
        unique_together = [("opportunity", "keyword", "language")]


class OpportunityDiscipline(models.Model):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="discipline_links")
    discipline = models.ForeignKey("disciplines.Discipline", on_delete=models.PROTECT, related_name="opportunity_links")
    is_primary = models.BooleanField(default=False)

    class Meta:
        unique_together = [("opportunity", "discipline")]


class OpportunityOrganization(models.Model):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="organization_links")
    organization = models.ForeignKey("organizations.Organization", on_delete=models.PROTECT, related_name="opportunity_links")
    role = models.CharField(max_length=40, choices=OrganizationRole.choices, db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = [("opportunity", "organization", "role")]


class OpportunityCountry(models.Model):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="country_links")
    country = models.ForeignKey("geography.Country", on_delete=models.PROTECT, related_name="opportunity_links")
    role = models.CharField(max_length=40, choices=GeographyRole.choices, db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = [("opportunity", "country", "role")]


class DateEvent(TimeStampedModel):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="date_events")
    event_type = models.CharField(max_length=40, choices=DateEventType.choices, db_index=True)
    label = models.CharField(max_length=200, blank=True)
    original_value = models.CharField(max_length=200, blank=True)
    normalized_value = models.DateTimeField(null=True, blank=True, db_index=True)
    calendar = models.CharField(max_length=40, blank=True)
    timezone = models.CharField(max_length=60, blank=True)
    precision = models.CharField(max_length=32, choices=DatePrecision.choices, default=DatePrecision.UNKNOWN)
    mandatory = models.BooleanField(default=False)
    status = models.CharField(max_length=40, blank=True)
    evidence = models.TextField(blank=True)
    source_url = models.URLField(blank=True)

    class Meta:
        ordering = ["normalized_value", "event_type"]
        unique_together = [("opportunity", "event_type", "normalized_value")]


class FinancialInfo(TimeStampedModel):
    opportunity = models.OneToOneField(Opportunity, on_delete=models.CASCADE, related_name="financial_information")
    support_types = models.JSONField(default=list, blank=True)
    funding_mechanism = models.CharField(max_length=120, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    original_currency_label = models.CharField(max_length=80, blank=True)
    minimum_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    maximum_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    fixed_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    per_project_minimum = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    per_project_maximum = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    total_program_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    annual_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    multi_year_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    amount_basis = models.CharField(max_length=120, blank=True)
    funding_duration = models.CharField(max_length=120, blank=True)
    number_of_awards = models.PositiveIntegerField(null=True, blank=True)
    co_funding_required = models.BooleanField(null=True, blank=True)
    co_funding_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    co_funding_percentage = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    indirect_costs_allowed = models.BooleanField(null=True, blank=True)
    indirect_cost_rate = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    eligible_costs = models.JSONField(default=list, blank=True)
    ineligible_costs = models.JSONField(default=list, blank=True)
    non_financial_support = models.TextField(blank=True)
    payment_method = models.CharField(max_length=120, blank=True)
    disbursement_schedule = models.TextField(blank=True)
    payment_restrictions = models.TextField(blank=True)
    financial_notes = models.TextField(blank=True)
    funding_evidence = models.JSONField(default=list, blank=True)


class EligibilityCondition(TimeStampedModel):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="eligibility_criteria")
    criterion_type = models.CharField(max_length=80, db_index=True)
    criterion_title = models.CharField(max_length=250, blank=True)
    value = models.JSONField(default=dict, blank=True)
    mandatory = models.BooleanField(default=True)
    verification_status = models.CharField(
        max_length=32, choices=ValidityStatus.choices, default=ValidityStatus.NEEDS_REVIEW
    )
    original_text = models.TextField(blank=True)
    language = models.CharField(max_length=10, blank=True)
    source = models.ForeignKey("sources.Source", null=True, blank=True, on_delete=models.PROTECT, related_name="eligibility_conditions")
    document = models.ForeignKey("sources.Document", null=True, blank=True, on_delete=models.PROTECT, related_name="eligibility_conditions")
    notes = models.TextField(blank=True)
    machine_evaluable = models.BooleanField(default=False)
    unknown_status = models.BooleanField(default=False)

    class Meta:
        ordering = ["criterion_type", "created_at"]


class ChangeEvent(TimeStampedModel):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="change_events")
    event_type = models.CharField(max_length=60, db_index=True)
    changed_field = models.CharField(max_length=120, blank=True)
    old_value = models.JSONField(null=True, blank=True)
    new_value = models.JSONField(null=True, blank=True)
    occurred_at = models.DateTimeField(default=timezone.now, db_index=True)
    description = models.TextField(blank=True)
    evidence_url = models.URLField(blank=True)
    version = models.PositiveIntegerField(default=1)

    class Meta:
        ordering = ["-occurred_at"]


class OpportunityRevision(TimeStampedModel):
    """A proposed change to a record, reviewed and published without mutating the live record.

    Supports the spec Â§18.4 workflow (Receive -> Validate -> Review -> Approve/Reject -> Publish -> Audit)
    for published records whose direct editing is intentionally blocked.
    """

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
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="revisions")
    payload = models.JSONField(default=dict)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_DRAFT, db_index=True)
    base_version = models.PositiveIntegerField(default=1)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="created_revisions"
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="reviewed_revisions"
    )
    review_notes = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["opportunity", "status"])]

    def __str__(self):
        return f"Revision {self.id} of {self.opportunity_id} ({self.status})"


class DeduplicationRecord(TimeStampedModel):
    opportunity = models.OneToOneField(Opportunity, on_delete=models.CASCADE, related_name="deduplication_record")
    canonical_record = models.ForeignKey(
        Opportunity, null=True, blank=True, on_delete=models.SET_NULL, related_name="deduplicated_variants"
    )
    source_record_id = models.CharField(max_length=200, blank=True)
    external_identifiers = models.JSONField(default=dict, blank=True)
    normalized_title = models.CharField(max_length=500, db_index=True)
    organization_ids = models.JSONField(default=list, blank=True)
    program = models.ForeignKey(
        "programs.ResearchProgram", null=True, blank=True, on_delete=models.SET_NULL, related_name="deduplication_records"
    )
    topic_code = models.CharField(max_length=120, blank=True)
    source_url = models.URLField(blank=True)
    possible_duplicate_status = models.CharField(
        max_length=32, choices=DeduplicationStatus.choices, default=DeduplicationStatus.UNIQUE, db_index=True
    )

    class Meta:
        ordering = ["normalized_title"]


class OpportunityRelation(models.Model):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="relations")
    related = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="related_from")
    relation_type = models.CharField(max_length=40, default="similar")
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = [("opportunity", "related", "relation_type")]


class Amendment(TimeStampedModel):
    opportunity = models.ForeignKey(Opportunity, on_delete=models.CASCADE, related_name="amendment_records")
    title = models.CharField(max_length=250)
    description = models.TextField(blank=True)
    url = models.URLField(blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    document = models.ForeignKey("sources.Document", null=True, blank=True, on_delete=models.PROTECT, related_name="amendments")
