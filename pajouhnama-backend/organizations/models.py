from django.db import models

from common.choices import OrganizationRole, ValidityStatus
from common.models import SearchableModel, TimeStampedModel


class Organization(SearchableModel, TimeStampedModel):
    name = models.CharField(max_length=300, db_index=True)
    original_name = models.CharField(max_length=300, blank=True)
    name_fa = models.CharField(max_length=300, blank=True, db_index=True)
    name_en = models.CharField(max_length=300, blank=True, db_index=True)
    short_name = models.CharField(max_length=120, blank=True)
    aliases = models.JSONField(default=list, blank=True)
    organization_identifier = models.CharField(max_length=120, blank=True, unique=True, null=True)
    organization_type = models.CharField(max_length=120, blank=True)
    country = models.ForeignKey("geography.Country", null=True, blank=True, on_delete=models.PROTECT, related_name="organizations")
    city = models.CharField(max_length=120, blank=True)
    description = models.TextField(blank=True)
    localized_descriptions = models.JSONField(default=dict, blank=True)
    official_website = models.URLField(blank=True)
    languages = models.JSONField(default=list, blank=True)
    public_contact_information = models.JSONField(default=dict, blank=True)
    research_fields = models.ManyToManyField("disciplines.Discipline", blank=True, related_name="organizations")
    logo_url = models.URLField(blank=True)
    support_types = models.JSONField(default=list, blank=True)
    information_validity_status = models.CharField(
        max_length=32, choices=ValidityStatus.choices, default=ValidityStatus.UNKNOWN, db_index=True
    )
    last_updated_at = models.DateTimeField(null=True, blank=True)
    source_ids = models.ManyToManyField("sources.Source", blank=True, related_name="organizations")

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    def get_search_source(self):
        return " ".join(
            [
                self.name,
                self.name_fa,
                self.name_en,
                self.original_name,
                self.short_name,
                " ".join(self.aliases),
                str(self.country) if self.country else "",
            ]
        )


class OrganizationRoleAssignment(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="role_assignments")
    role = models.CharField(max_length=40, choices=OrganizationRole.choices)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("organization", "role")]
        ordering = ["role"]

    def __str__(self):
        return f"{self.organization} - {self.get_role_display()}"
