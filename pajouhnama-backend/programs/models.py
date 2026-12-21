from django.db import models

from common.choices import PublicationStatus, ValidityStatus
from common.models import PublishableModel, SearchableModel, TimeStampedModel, UUIDModel


class ResearchProgram(UUIDModel, PublishableModel, SearchableModel, TimeStampedModel):
    """A research programme that can host several independent topics and rounds."""

    slug = models.SlugField(max_length=300, unique=True)
    name = models.CharField(max_length=300, db_index=True)
    original_name = models.CharField(max_length=300, blank=True)
    localized_names = models.JSONField(default=dict, blank=True)
    short_name = models.CharField(max_length=150, blank=True)
    aliases = models.JSONField(default=list, blank=True)
    official_id = models.CharField(max_length=200, blank=True, db_index=True)
    description = models.TextField(blank=True)
    localized_descriptions = models.JSONField(default=dict, blank=True)
    objectives = models.JSONField(default=list, blank=True)
    program_year = models.PositiveIntegerField(null=True, blank=True, db_index=True)
    program_round = models.CharField(max_length=120, blank=True, db_index=True)
    total_program_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    original_currency_label = models.CharField(max_length=80, blank=True)
    general_dates = models.JSONField(default=list, blank=True)
    general_eligibility = models.JSONField(default=list, blank=True)
    general_documents = models.JSONField(default=list, blank=True)
    previous_round_ids = models.JSONField(default=list, blank=True)
    parent_program = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.PROTECT, related_name="child_programs"
    )
    sponsor_organizations = models.ManyToManyField(
        "organizations.Organization", blank=True, related_name="programs"
    )
    sources = models.ManyToManyField("sources.Source", blank=True, related_name="programs")
    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.PROTECT, related_name="programs"
    )
    official_program_url = models.URLField(blank=True)
    validity_status = models.CharField(
        max_length=32, choices=ValidityStatus.choices, default=ValidityStatus.UNKNOWN, db_index=True
    )
    review_notes = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]
        indexes = [models.Index(fields=["program_year", "publication_status"])]

    def __str__(self):
        return self.name

    def get_search_source(self):
        return " ".join(
            [
                self.name,
                self.original_name,
                self.short_name,
                self.official_id,
                self.program_round,
                self.description,
                " ".join(self.aliases),
                " ".join(str(value) for value in self.localized_names.values()),
                " ".join(self.sponsor_organizations.values_list("name", flat=True)),
            ]
        )


class ProgramRound(UUIDModel, TimeStampedModel):
    """Every new round is stored as an independent record (spec §8)."""

    program = models.ForeignKey(ResearchProgram, on_delete=models.CASCADE, related_name="rounds")
    round_label = models.CharField(max_length=120, db_index=True)
    program_year = models.PositiveIntegerField(null=True, blank=True)
    description = models.TextField(blank=True)
    objectives = models.JSONField(default=list, blank=True)
    opening_date = models.DateField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True, db_index=True)
    announcement_date = models.DateField(null=True, blank=True)
    total_round_budget = models.DecimalField(max_digits=24, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    previous_round = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.SET_NULL, related_name="next_rounds"
    )
    official_url = models.URLField(blank=True)
    publication_status = models.CharField(
        max_length=32, choices=PublicationStatus.choices, default=PublicationStatus.DRAFT, db_index=True
    )

    class Meta:
        ordering = ["program", "-program_year", "round_label"]
        unique_together = [("program", "round_label", "program_year")]

    def __str__(self):
        return f"{self.program} / {self.round_label}"


class ProgramTopic(models.Model):
    """Independent topics inside a parent programme.

    The programme total budget must never be confused with an individual topic
    ceiling, therefore ``individual_budget`` is stored separately (spec §8).
    """

    program = models.ForeignKey(ResearchProgram, on_delete=models.CASCADE, related_name="topics")
    round = models.ForeignKey(ProgramRound, null=True, blank=True, on_delete=models.SET_NULL, related_name="topics")
    topic_code = models.CharField(max_length=120, db_index=True)
    title = models.CharField(max_length=400)
    description = models.TextField(blank=True)
    individual_budget = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    independent_eligibility = models.JSONField(default=list, blank=True)
    individual_deadline = models.DateTimeField(null=True, blank=True)
    application_url = models.URLField(blank=True)
    documents = models.JSONField(default=list, blank=True)
    relationship_to_parent_program = models.CharField(max_length=200, blank=True)
    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.PROTECT, related_name="program_topics"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["program", "topic_code"]
        unique_together = [("program", "topic_code")]

    def __str__(self):
        return f"{self.program} [{self.topic_code}] {self.title}"


class FundedProject(UUIDModel, TimeStampedModel):
    """Archive of projects that were funded or executed (kept separate from calls)."""

    title = models.CharField(max_length=400, db_index=True)
    original_title = models.CharField(max_length=400, blank=True)
    original_language = models.CharField(max_length=10, default="en")
    localized_titles = models.JSONField(default=dict, blank=True)
    program = models.ForeignKey(
        ResearchProgram, null=True, blank=True, on_delete=models.SET_NULL, related_name="funded_projects"
    )
    organization = models.ForeignKey(
        "organizations.Organization", null=True, blank=True, on_delete=models.SET_NULL, related_name="funded_projects"
    )
    country = models.ForeignKey(
        "geography.Country", null=True, blank=True, on_delete=models.SET_NULL, related_name="funded_projects"
    )
    main_discipline = models.ForeignKey(
        "disciplines.Discipline", null=True, blank=True, on_delete=models.SET_NULL, related_name="funded_projects"
    )
    summary = models.TextField(blank=True)
    principal_investigator = models.CharField(max_length=250, blank=True)
    funded_amount = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    currency = models.CharField(max_length=20, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    source_url = models.URLField(blank=True)
    publication_status = models.CharField(
        max_length=32, choices=PublicationStatus.choices, default=PublicationStatus.DRAFT, db_index=True
    )

    class Meta:
        ordering = ["-start_date", "title"]

    def __str__(self):
        return self.title
