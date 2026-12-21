from django.db import models

from common.choices import (
    AcademicDegree,
    ApplicantType,
    CareerStage,
    PublicationStatus,
    ValidityStatus,
)
from common.models import PublishableModel, SearchableModel, TimeStampedModel, UUIDModel


class ResearchNeed(UUIDModel, PublishableModel, SearchableModel, TimeStampedModel):
    """An independent research need. It is *not* an Opportunity without a budget."""

    slug = models.SlugField(max_length=300, unique=True)
    title = models.CharField(max_length=400, db_index=True)
    original_title = models.CharField(max_length=400, blank=True)
    original_language = models.CharField(max_length=10, default="fa", db_index=True)
    localized_titles = models.JSONField(default=dict, blank=True)
    short_title = models.CharField(max_length=250, blank=True)
    official_id = models.CharField(max_length=200, blank=True, db_index=True)
    internal_id = models.CharField(max_length=80, unique=True, db_index=True)

    organization = models.ForeignKey(
        "organizations.Organization", null=True, blank=True, on_delete=models.PROTECT, related_name="research_needs"
    )
    country = models.ForeignKey(
        "geography.Country", null=True, blank=True, on_delete=models.PROTECT, related_name="research_needs"
    )
    primary_source = models.ForeignKey(
        "sources.Source", null=True, blank=True, on_delete=models.PROTECT, related_name="research_needs"
    )
    supporting_sources = models.ManyToManyField("sources.Source", blank=True, related_name="supported_research_needs")

    summary = models.TextField(blank=True)
    problem_statement = models.TextField(blank=True)
    background = models.TextField(blank=True)
    necessity = models.TextField(blank=True)
    main_objective = models.TextField(blank=True)
    research_questions = models.JSONField(default=list, blank=True)
    expected_results = models.JSONField(default=list, blank=True)
    expected_outputs = models.JSONField(default=list, blank=True)
    applications_of_results = models.TextField(blank=True)

    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.PROTECT, related_name="research_needs"
    )
    sub_disciplines = models.ManyToManyField("disciplines.Discipline", blank=True, related_name="needs_as_subdiscipline")
    keywords = models.JSONField(default=list, blank=True)
    required_research_type = models.CharField(max_length=120, blank=True)
    priority = models.CharField(max_length=40, blank=True, db_index=True)

    suitable_for_masters = models.BooleanField(default=False)
    suitable_for_phd = models.BooleanField(default=False)
    collaboration_proposal_allowed = models.BooleanField(default=False)
    desired_applicant_types = models.JSONField(default=list, blank=True)
    required_degree = models.CharField(max_length=40, choices=AcademicDegree.choices, default=AcademicDegree.UNKNOWN)
    career_stage = models.CharField(max_length=40, choices=CareerStage.choices, default=CareerStage.UNKNOWN)

    funding_status = models.CharField(max_length=60, blank=True, db_index=True)
    funding_information = models.JSONField(default=dict, blank=True)
    deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    publication_date = models.DateField(null=True, blank=True)
    last_reviewed_at = models.DateTimeField(null=True, blank=True)

    primary_document = models.ForeignKey(
        "sources.Document", null=True, blank=True, on_delete=models.SET_NULL, related_name="needs_as_primary"
    )
    persistent_documents = models.ManyToManyField("sources.Document", blank=True, related_name="research_needs")
    public_contact = models.JSONField(default=dict, blank=True)
    expression_of_interest_url = models.URLField(blank=True)
    source_evidence = models.JSONField(default=list, blank=True)

    related_opportunities = models.ManyToManyField(
        "opportunities.Opportunity", blank=True, related_name="related_research_needs"
    )
    related_needs = models.ManyToManyField("self", blank=True)

    validity_status = models.CharField(
        max_length=32, choices=ValidityStatus.choices, default=ValidityStatus.UNKNOWN, db_index=True
    )
    is_actionable = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["-publication_date", "-created_at"]
        indexes = [
            models.Index(fields=["publication_status", "validity_status"]),
            models.Index(fields=["search_text"]),
        ]

    def __str__(self):
        return self.title

    def get_search_source(self):
        parts = [
            self.internal_id,
            self.official_id,
            self.title,
            self.original_title,
            self.short_title,
            self.summary,
            self.problem_statement,
            self.background,
            self.necessity,
            self.main_objective,
            self.applications_of_results,
            " ".join(str(value) for value in self.localized_titles.values()),
            " ".join(self.keywords) if isinstance(self.keywords, list) else "",
        ]
        if self.organization:
            parts.append(self.organization.name)
        if self.country:
            parts.extend([self.country.name_fa, self.country.name_en])
        if self.main_discipline:
            parts.extend([self.main_discipline.name_fa, self.main_discipline.name_en])
        return " ".join(part for part in parts if part)
