import uuid

from django.db import models

from .normalization import normalize_for_search


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class UUIDModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    class Meta:
        abstract = True


class PublishableModel(models.Model):
    publication_status = models.CharField(
        max_length=32,
        choices=[
            ("draft", "Draft"),
            ("pending_review", "Pending Review"),
            ("published", "Published"),
            ("rejected", "Rejected"),
            ("withdrawn", "Withdrawn"),
            ("archived", "Archived"),
        ],
        default="draft",
        db_index=True,
    )
    published_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        abstract = True


class SearchableModel(models.Model):
    search_text = models.TextField(blank=True, db_index=True)

    class Meta:
        abstract = True

    def get_search_source(self) -> str:
        return ""

    def refresh_search_text(self, save: bool = True):
        self.search_text = normalize_for_search(self.get_search_source())
        if save and self.pk:
            type(self).objects.filter(pk=self.pk).update(search_text=self.search_text)
        return self.search_text

    def save(self, *args, **kwargs):
        update_fields = kwargs.get("update_fields")
        super().save(*args, **kwargs)
        if update_fields is None or "search_text" not in update_fields:
            self.refresh_search_text(save=True)
