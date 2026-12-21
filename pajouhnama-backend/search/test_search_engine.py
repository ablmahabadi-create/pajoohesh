from django.test import TestCase

from common.money import compare_amounts
from opportunities.models import EligibilityCondition, Opportunity, OpportunityKeyword
from opportunities.filters import OpportunityFilter
from search.engine import SearchEngine, parse_query
from search.glossary import build_maps
from search.models import GlossaryConcept, GlossaryTerm
from geography.models import Country


class SearchEngineTests(TestCase):
    def test_keyword_changes_refresh_search_index(self):
        opportunity = Opportunity.objects.create(slug="indexed", internal_id="indexed", original_title="Test", opportunity_type="open_grant")
        keyword = OpportunityKeyword.objects.create(opportunity=opportunity, keyword="Astronomy", normalized_keyword="astronomy")
        opportunity.refresh_from_db()
        self.assertIn("astronomy", opportunity.search_text)
        result = SearchEngine().search(parse_query("astronomy"), Opportunity.objects.all(), [])
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [opportunity.pk])
        keyword.delete()
        opportunity.refresh_from_db()
        self.assertNotIn("astronomy", opportunity.search_text)

    def test_country_relation_and_rename_refresh_search_index(self):
        opportunity = Opportunity.objects.create(slug="geographic", internal_id="geographic", original_title="Test", opportunity_type="open_grant")
        country = Country.objects.create(iso_code="XY", name_en="Firstland", name_fa="Firstland")
        opportunity.countries.add(country, through_defaults={"role": "host"})
        opportunity.refresh_from_db()
        self.assertIn("firstland", opportunity.search_text)
        country.name_en = "Secondland"
        country.save()
        opportunity.refresh_from_db()
        self.assertIn("secondland", opportunity.search_text)
        opportunity.countries.remove(country)
        opportunity.refresh_from_db()
        self.assertNotIn("secondland", opportunity.search_text)

    def test_postgres_candidate_search_keeps_related_results(self):
        religious = Opportunity.objects.create(slug="faith-pg", internal_id="faith-pg", original_title="Religious Education", opportunity_type="open_grant")
        moral = Opportunity.objects.create(slug="ethics-pg", internal_id="ethics-pg", original_title="Moral Education", opportunity_type="open_grant")
        engine = SearchEngine({"religious education": ["religious instruction"]}, {"religious education": ["moral education"]})
        result = engine.search(parse_query("religious education"), Opportunity.objects.all(), [])
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [religious.pk])
        self.assertEqual([hit["obj"].pk for hit in result["related"]], [moral.pk])
    def test_json_filters_match_exact_list_members(self):
        matching = Opportunity.objects.create(slug="match", internal_id="match", original_title="Matching", opportunity_type="open_grant", support_types=["grant"])
        Opportunity.objects.create(slug="nonmatch", internal_id="nonmatch", original_title="Other", opportunity_type="open_grant", support_types=["grant_extra"])
        EligibilityCondition.objects.create(opportunity=matching, criterion_type="career_stage", value={"allowed": ["early"]})
        result = OpportunityFilter({"support_type": "grant", "career_stage": "early"}, queryset=Opportunity.objects.all())
        self.assertTrue(result.is_valid())
        self.assertEqual(list(result.qs), [matching])

    def test_nonexpanding_glossary_term_is_related_only(self):
        concept = GlossaryConcept.objects.create(slug="sample", name_fa="sample", name_en="sample")
        GlossaryTerm.objects.create(concept=concept, term="alpha", language="en")
        GlossaryTerm.objects.create(concept=concept, term="beta", language="en", expand_by_default=False)
        expansion, related = build_maps()
        self.assertNotIn("beta", expansion.get("alpha", []))
        self.assertIn("beta", related["alpha"])

    def test_facets_follow_search_query_and_validate_filters(self):
        Opportunity.objects.create(slug="alpha", internal_id="alpha", original_title="Alpha research", opportunity_type="open_grant", publication_status="published")
        Opportunity.objects.create(slug="beta", internal_id="beta", original_title="Beta research", opportunity_type="open_grant", publication_status="published")
        response = self.client.get("/api/v1/search/facets/", {"q": "Alpha"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["count"], 1)
        for path in ("/api/v1/search/", "/api/v1/search/facets/"):
            self.assertEqual(self.client.get(path, {"collection_type": "invalid"}).status_code, 400)
    def test_cross_language_expansion_only_matches_relevant_record(self):
        relevant = Opportunity.objects.create(slug="religious", internal_id="one", original_title="Religious Education", opportunity_type="open_grant")
        Opportunity.objects.create(slug="other", internal_id="two", original_title="Other subject", opportunity_type="open_grant")
        engine = SearchEngine({"تربیت دینی": ["religious education"]})
        result = engine.search(parse_query("تربیت دینی"), Opportunity.objects.all(), [])
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [relevant.pk])

    def test_currencies_are_not_compared_without_conversion(self):
        self.assertEqual(compare_amounts(10, "IRR", 10, "IRT"), "needs_review")

    def test_related_concepts_require_entire_phrase(self):
        religious = Opportunity.objects.create(slug="faith", internal_id="faith", original_title="Religious Education", opportunity_type="open_grant")
        moral = Opportunity.objects.create(slug="ethics", internal_id="ethics", original_title="Moral Education", opportunity_type="open_grant")
        unrelated = Opportunity.objects.create(slug="education", internal_id="education", original_title="Medical Education", opportunity_type="open_grant")
        engine = SearchEngine(related_map={"religious education": ["moral education"]})
        result = engine.search(parse_query("religious education"), Opportunity.objects.all(), [])
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [religious.pk])
        self.assertEqual([hit["obj"].pk for hit in result["related"]], [moral.pk])

    def test_db_preordering_keeps_title_match_in_limited_slice(self):
        summary_match = Opportunity.objects.create(
            slug="summary-match", internal_id="summary-match", original_title="Other topic",
            summary="quantum computing grant", opportunity_type="open_grant",
        )
        title_match = Opportunity.objects.create(
            slug="title-match", internal_id="title-match", original_title="Quantum Computing grant",
            opportunity_type="open_grant",
        )
        result = SearchEngine().search(
            parse_query("quantum computing"), Opportunity.objects.all(), [], limit=1
        )
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [title_match.pk])
        self.assertNotEqual(result["hits"][0].obj.pk, summary_match.pk)
