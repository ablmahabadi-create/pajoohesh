"""Verify the demo fixtures and the two mandatory bilingual search examples (§32)."""

from django.core.management import call_command
from django.test import TestCase

from search.engine import SearchEngine, parse_query, published_opportunities
from search.glossary import build_maps


class DemoSeedTests(TestCase):
    def test_seed_demo_and_mandatory_bilingual_examples(self):
        call_command("seed_demo", "--no-users", verbosity=0)
        expansion, related = build_maps()
        engine = SearchEngine(expansion, related)

        result = engine.search(parse_query("تربیت دینی"), published_opportunities(), [])
        hit_titles = [hit.obj.original_title for hit in result["hits"]]
        related_titles = [item["obj"].original_title for item in result["related"]]

        self.assertIn("Religious Education in the Digital Age", hit_titles)
        self.assertIn("Moral Education and Ethics Curriculum", related_titles)
        self.assertNotIn("Moral Education and Ethics Curriculum", hit_titles)
