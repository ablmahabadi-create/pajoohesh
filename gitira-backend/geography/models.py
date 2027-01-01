from django.db import models

from common.models import SearchableModel, TimeStampedModel


class Country(SearchableModel, TimeStampedModel):
    iso_code = models.CharField(max_length=2, unique=True)
    iso3_code = models.CharField(max_length=3, unique=True)
    name_fa = models.CharField(max_length=150, db_index=True)
    name_en = models.CharField(max_length=150, db_index=True)
    original_name = models.CharField(max_length=150, blank=True)
    region = models.CharField(max_length=120, blank=True)
    continent = models.CharField(max_length=120, blank=True)
    aliases = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["name_en"]
        verbose_name_plural = "countries"

    def __str__(self):
        return f"{self.name_en} ({self.iso_code})"

    def get_search_source(self):
        return " ".join(
            [self.name_fa, self.name_en, self.original_name, self.iso_code, self.iso3_code, " ".join(self.aliases)]
        )
