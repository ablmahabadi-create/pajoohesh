from django.db import models

from common.choices import RelationshipType
from common.models import TimeStampedModel
from common.normalization import normalize_for_search


class GlossaryConcept(models.Model):
    """A canonical bilingual concept such as Artificial Intelligence / هوش مصنوعی."""

    slug = models.SlugField(max_length=120, unique=True)
    name_fa = models.CharField(max_length=200, db_index=True)
    name_en = models.CharField(max_length=200, db_index=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name_en"]

    def __str__(self):
        return f"{self.name_en} / {self.name_fa}"


class GlossaryTerm(TimeStampedModel):
    concept = models.ForeignKey(GlossaryConcept, on_delete=models.CASCADE, related_name="terms")
    term = models.CharField(max_length=200, db_index=True)
    language = models.CharField(max_length=10, db_index=True)
    normalized_term = models.CharField(max_length=200, db_index=True)
    relationship_type = models.CharField(
        max_length=30, choices=RelationshipType.choices, default=RelationshipType.EXACT_EQUIVALENT
    )
    expand_by_default = models.BooleanField(default=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["term"]
        unique_together = [("term", "language", "concept")]
        indexes = [models.Index(fields=["normalized_term", "language"])]

    def __str__(self):
        return f"{self.term} ({self.language})"

    def save(self, *args, **kwargs):
        self.normalized_term = normalize_for_search(self.term)
        super().save(*args, **kwargs)


class TermRelation(TimeStampedModel):
    """An explicit relationship between two glossary terms of different concepts."""

    from_term = models.ForeignKey(GlossaryTerm, on_delete=models.CASCADE, related_name="outgoing_relations")
    to_term = models.ForeignKey(GlossaryTerm, on_delete=models.CASCADE, related_name="incoming_relations")
    relationship_type = models.CharField(max_length=30, choices=RelationshipType.choices)
    expand_by_default = models.BooleanField(default=False)
    notes = models.TextField(blank=True)

    class Meta:
        unique_together = [("from_term", "to_term", "relationship_type")]

    def __str__(self):
        return f"{self.from_term} -> {self.to_term} ({self.relationship_type})"
