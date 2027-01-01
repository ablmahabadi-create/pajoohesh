"""Builds bilingual expansion and related-concept maps from the glossary tables."""

from __future__ import annotations

from common.choices import RelationshipType

from .models import GlossaryTerm, TermRelation


def build_maps() -> tuple[dict, dict]:
    """Return ``(expansion_map, related_map)`` keyed by normalized term.

    * exact equivalents / synonyms / acronyms that are marked ``expand_by_default``
      go into ``expansion_map`` (searched as part of the main result set).
    * merely related concepts go into ``related_map`` (separate bucket).
    """
    expansion: dict[str, set[str]] = {}
    related: dict[str, set[str]] = {}

    def add(target: dict, key: str, value: str):
        if not key or not value or key == value:
            return
        target.setdefault(key, set()).add(value)

    # 1. Terms sharing the same concept are exact equivalents of each other.
    by_concept: dict[int, list[GlossaryTerm]] = {}
    for term in GlossaryTerm.objects.all():
        by_concept.setdefault(term.concept_id, []).append(term)
    for terms in by_concept.values():
        for term in terms:
            for other in terms:
                if term.id == other.id:
                    continue
                if term.expand_by_default and other.expand_by_default:
                    add(expansion, term.normalized_term, other.normalized_term)
                else:
                    add(related, term.normalized_term, other.normalized_term)

    # 2. Explicit inter-concept relations.
    for relation in TermRelation.objects.select_related("from_term", "to_term"):
        key = relation.from_term.normalized_term
        value = relation.to_term.normalized_term
        if relation.expand_by_default and relation.relationship_type in {
            RelationshipType.EXACT_EQUIVALENT,
            RelationshipType.SYNONYM,
            RelationshipType.ACRONYM,
        }:
            add(expansion, key, value)
        else:
            add(related, key, value)

    return (
        {key: sorted(values) for key, values in expansion.items()},
        {key: sorted(values) for key, values in related.items()},
    )


def default_glossary_data() -> list[dict]:
    """Seed data for the bilingual glossary (marketing examples from spec §15.4)."""
    return [
        {"slug": "artificial-intelligence", "name_fa": "هوش مصنوعی", "name_en": "Artificial Intelligence",
         "synonyms": [("AI", "en", True), ("هوش مصنوعي", "fa", True)]},
        {"slug": "machine-learning", "name_fa": "یادگیری ماشین", "name_en": "Machine Learning",
         "synonyms": [("ML", "en", True)]},
        {"slug": "religious-education", "name_fa": "تربیت دینی", "name_en": "Religious Education",
         "synonyms": [("Religious Education", "en", True), ("تربیت دینی", "fa", True)]},
        {"slug": "moral-education", "name_fa": "تربیت اخلاقی", "name_en": "Moral Education",
         "synonyms": [("Moral Education", "en", True), ("تربیت اخلاقی", "fa", True)]},
        {"slug": "renewable-energy", "name_fa": "انرژی تجدیدپذیر", "name_en": "Renewable Energy",
         "synonyms": [("Energy تجدیدپذیر", "fa", True)]},
        {"slug": "climate-change", "name_fa": "تغییر اقلیم", "name_en": "Climate Change",
         "synonyms": [("Climate Change", "en", True)]},
        {"slug": "educational-sciences", "name_fa": "علوم تربیتی", "name_en": "Educational Sciences",
         "synonyms": [("Educational Sciences", "en", True)]},
        {"slug": "biotechnology", "name_fa": "زیست‌فناوری", "name_en": "Biotechnology",
         "synonyms": []},
    ]


def related_concept_links() -> list[tuple[str, str]]:
    """Pairs of normalized terms that are related but must NOT auto-expand."""
    return [
        ("تربیت دینی", "تربیت اخلاقی"),
        ("religious education", "moral education"),
    ]
