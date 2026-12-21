from django.test import TestCase

from opportunities.eligibility import EligibilityEngine
from opportunities.models import EligibilityCondition, Opportunity


class EligibilityTests(TestCase):
    def setUp(self):
        self.opportunity = Opportunity.objects.create(slug="eligibility", internal_id="eligibility", original_title="Test", opportunity_type="open_grant")

    def test_unverified_condition_cannot_produce_definitive_mismatch(self):
        EligibilityCondition.objects.create(opportunity=self.opportunity, criterion_type="nationality", value={"allowed": ["DE"]}, mandatory=True, machine_evaluable=True, verification_status="needs_review")
        result = EligibilityEngine().evaluate(self.opportunity, {"nationality": "IR"})
        self.assertEqual(result["overall_result"], "needs_review")

    def test_verified_condition_reports_mismatch(self):
        EligibilityCondition.objects.create(opportunity=self.opportunity, criterion_type="nationality", value={"allowed": ["DE"]}, mandatory=True, machine_evaluable=True, verification_status="verified")
        result = EligibilityEngine().evaluate(self.opportunity, {"nationality": "IR"})
        self.assertEqual(result["overall_result"], "mismatch")

    def test_zero_cofunding_does_not_count_as_available(self):
        self.opportunity.co_funding_required = True
        result = EligibilityEngine().evaluate(self.opportunity, {"co_funding_capacity": 0})
        self.assertEqual(result["overall_result"], "mismatch")
