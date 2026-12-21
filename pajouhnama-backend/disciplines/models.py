from django.db import models

from common.models import SearchableModel, TimeStampedModel


class Discipline(SearchableModel, TimeStampedModel):
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="children")
    code = models.CharField(max_length=60, unique=True)
    name_fa = models.CharField(max_length=200, db_index=True)
    name_en = models.CharField(max_length=200, db_index=True)
    original_name = models.CharField(max_length=200, blank=True)
    aliases = models.JSONField(default=list, blank=True)
    description = models.TextField(blank=True)
    classification_system = models.CharField(max_length=120, blank=True)
    external_classification_code = models.CharField(max_length=120, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["code"]

    def __str__(self):
        return f"{self.name_en} ({self.code})"

    def get_search_source(self):
        return " ".join([self.name_fa, self.name_en, self.original_name, self.code, " ".join(self.aliases)])
