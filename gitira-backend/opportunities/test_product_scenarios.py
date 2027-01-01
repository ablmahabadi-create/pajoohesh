"""Product scenarios required by spec §31.5 (one test per scenario)."""

from datetime import timedelta
from decimal import Decimal
from uuid import uuid4

from django.contrib.auth import get_user_model
from django.contrib.contenttypes.models import ContentType
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from common.choices import AcceptanceStatus, PublicationStatus
from common.clock import override_now
from common.money import compare_amounts, is_announced, is_real_zero
from geography.models import Country
from organizations.models import Organization, OrganizationRoleAssignment
from programs.models import ProgramRound, ProgramTopic, ResearchProgram
from research_needs.models import ResearchNeed
from sources.models import Document, Source, Translation
from submissions.models import CorrectionRequest, OpportunitySuggestion

from .dates import (
    compute_next_required_deadline,
    deadline_precision_warning,
    derive_acceptance_status,
)
from .dedup import find_possible_duplicates, refresh_dedup_record
from .eligibility import EligibilityEngine
from .filters import OpportunityFilter
from .models import (
    Amendment,
    DeduplicationRecord,
    EligibilityCondition,
    Opportunity,
    OpportunityCountry,
    OpportunityDiscipline,
    OpportunityOrganization,
)
from .services import apply_status_change
from disciplines.models import Discipline


class ProductScenarioTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="scenario", email="s@example.com")
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.moment = timezone.now()

    def _opp(self, **kwargs):
        defaults = {
            "slug": f"opp-{uuid4().hex[:8]}",
            "internal_id": f"opp-{uuid4().hex[:8]}",
            "original_title": "Research opportunity",
            "opportunity_type": "open_grant",
            "publication_status": PublicationStatus.PUBLISHED,
        }
        defaults.update(kwargs)
        return Opportunity.objects.create(**defaults)

    # 1
    def test_01_unknown_amount_is_distinct_from_zero(self):
        opportunity = self._opp(minimum_amount=None, maximum_amount=None)
        self.assertFalse(is_announced(opportunity.minimum_amount))
        self.assertFalse(is_real_zero(opportunity.maximum_amount))
        self.assertEqual(compare_amounts(None, "USD", 10, "USD"), "needs_review")

    # 2
    def test_02_real_zero_amount_is_announced(self):
        opportunity = self._opp(minimum_amount=Decimal("0"), maximum_amount=Decimal("0"))
        self.assertTrue(is_announced(opportunity.minimum_amount))
        self.assertTrue(is_real_zero(opportunity.maximum_amount))

    # 3
    def test_03_total_budget_is_not_used_as_per_project_cap(self):
        opportunity = self._opp(total_program_budget=Decimal("5000000"), per_project_maximum=None, maximum_amount=None)
        self.assertIsNone(opportunity.per_project_maximum)
        filtered = OpportunityFilter({"max_amount": "1000000"}, queryset=Opportunity.objects.all())
        self.assertTrue(filtered.is_valid())
        self.assertNotIn(opportunity, list(filtered.qs))

    # 4
    def test_04_multiple_currencies_are_not_compared(self):
        usd = self._opp(currency="USD", maximum_amount=Decimal("1000"))
        eur = self._opp(currency="EUR", maximum_amount=Decimal("1000"))
        self.assertEqual(compare_amounts(1000, "USD", 1000, "EUR"), "needs_review")
        filtered = OpportunityFilter({"currency": "usd"}, queryset=Opportunity.objects.all())
        self.assertEqual(list(filtered.qs), [usd])
        self.assertNotIn(eur, list(filtered.qs))

    # 5
    def test_05_multi_year_budget_is_preserved_not_split(self):
        opportunity = self._opp(
            multi_year_budget=Decimal("3000000"), annual_budget=None, funding_duration="3 years"
        )
        self.assertEqual(opportunity.multi_year_budget, Decimal("3000000"))
        self.assertIsNone(opportunity.annual_budget)
        self.assertEqual(opportunity.funding_duration, "3 years")

    # 6
    def test_06_co_funding_required_is_evaluated(self):
        opportunity = self._opp(co_funding_required=True, co_funding_percentage=Decimal("20"))
        result = EligibilityEngine().evaluate(opportunity, {"co_funding_capacity": 0})
        co_funding = [c for c in result["criteria"] if c["criterion_id"] == "derived.co_funding"][0]
        self.assertEqual(co_funding["result"], "mismatch")

    # 7
    def test_07_no_co_funding_requirement_is_compatible(self):
        opportunity = self._opp(co_funding_required=False)
        result = EligibilityEngine().evaluate(opportunity, {})
        co_funding = [c for c in result["criteria"] if c["criterion_id"] == "derived.co_funding"][0]
        self.assertEqual(co_funding["result"], "compatible")

    # 8
    def test_08_indirect_costs_are_structured(self):
        opportunity = self._opp(
            indirect_costs_allowed=True,
            indirect_cost_rate=Decimal("15.00"),
            eligible_costs=["travel", "equipment"],
            ineligible_costs=["alcohol"],
        )
        self.assertTrue(opportunity.indirect_costs_allowed)
        self.assertEqual(opportunity.indirect_cost_rate, Decimal("15.00"))
        self.assertEqual(opportunity.eligible_costs, ["travel", "equipment"])

    # 9
    def test_09_extended_call_keeps_previous_deadline(self):
        opportunity = self._opp(
            is_extended=True,
            extension_date=self.moment.date(),
            previous_deadlines=[{"field": "full_proposal_deadline", "value": "2026-01-01"}],
        )
        self.assertTrue(opportunity.is_extended)
        self.assertEqual(opportunity.previous_deadlines[0]["value"], "2026-01-01")

    # 10
    def test_10_call_with_amendment_is_recorded(self):
        opportunity = self._opp(has_amendment=True)
        Amendment.objects.create(opportunity=opportunity, title="Amendment 1")
        self.assertEqual(opportunity.amendment_records.count(), 1)
        filtered = OpportunityFilter({"has_amendment": "true"}, queryset=Opportunity.objects.all())
        self.assertIn(opportunity, list(filtered.qs))

    # 11
    def test_11_closed_call_when_all_deadlines_passed(self):
        opportunity = self._opp(full_proposal_deadline=self.moment - timedelta(days=1))
        with override_now(self.moment):
            self.assertEqual(derive_acceptance_status(opportunity), AcceptanceStatus.CLOSED)

    # 12
    def test_12_cancelled_call(self):
        opportunity = self._opp()
        apply_status_change(opportunity, AcceptanceStatus.CANCELLED, actor=self.user)
        opportunity.refresh_from_db()
        self.assertTrue(opportunity.is_cancelled)
        self.assertEqual(derive_acceptance_status(opportunity), AcceptanceStatus.CANCELLED)

    # 13
    def test_13_suspended_call(self):
        opportunity = self._opp()
        apply_status_change(opportunity, AcceptanceStatus.SUSPENDED, actor=self.user)
        opportunity.refresh_from_db()
        self.assertTrue(opportunity.is_suspended)
        self.assertEqual(derive_acceptance_status(opportunity), AcceptanceStatus.SUSPENDED)

    # 14
    def test_14_upcoming_call(self):
        opportunity = self._opp(opening_date=(self.moment + timedelta(days=10)).date())
        with override_now(self.moment):
            self.assertEqual(derive_acceptance_status(opportunity), AcceptanceStatus.UPCOMING)

    # 15
    def test_15_rolling_acceptance(self):
        opportunity = self._opp(rolling_acceptance=True)
        self.assertEqual(derive_acceptance_status(opportunity), AcceptanceStatus.ROLLING)

    # 16
    def test_16_deadline_without_time_warns(self):
        opportunity = self._opp(
            registration_deadline=self.moment + timedelta(days=5), date_precision="day"
        )
        self.assertIsNotNone(deadline_precision_warning(opportunity))

    # 17
    def test_17_deadline_with_timezone_is_timezone_aware(self):
        deadline = self.moment + timedelta(days=5)
        opportunity = self._opp(registration_deadline=deadline, original_timezone="Europe/Berlin")
        self.assertEqual(opportunity.original_timezone, "Europe/Berlin")
        self.assertIsNotNone(opportunity.registration_deadline.tzinfo)

    # 18
    def test_18_unknown_deadline(self):
        opportunity = self._opp()
        with override_now(self.moment):
            self.assertEqual(derive_acceptance_status(opportunity), "unknown")
            self.assertIsNone(compute_next_required_deadline(opportunity))

    # 19
    def test_19_mandatory_pre_registration_in_the_past(self):
        opportunity = self._opp(
            mandatory_pre_registration=True,
            pre_registration_deadline=self.moment - timedelta(days=2),
        )
        with override_now(self.moment):
            self.assertEqual(derive_acceptance_status(opportunity), AcceptanceStatus.CLOSED)

    # 20
    def test_20_source_unavailable(self):
        source = Source.objects.create(name="Broken source", status="unavailable", public_visibility=False)
        opportunity = self._opp(primary_source=source, source_access_status="unavailable")
        self.assertEqual(opportunity.source_access_status, "unavailable")
        self.assertFalse(source.public_visibility)

    # 21
    def test_21_broken_link_correction_does_not_alter_opportunity(self):
        opportunity = self._opp(original_source_url="https://example.org/call")
        response = self.client.post(
            "/api/v1/corrections/",
            {"opportunity": str(opportunity.pk), "report_type": "broken_link", "description": "404"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.original_source_url, "https://example.org/call")

    # 22
    def test_22_conflicting_data_requires_review(self):
        opportunity = self._opp(validity_status="conflicting")
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="applicant_type",
            value={"allowed": ["student"]},
            verification_status="conflicting",
        )
        result = EligibilityEngine().evaluate(opportunity, {"applicant_type": "student"})
        criterion = [c for c in result["criteria"] if c["criterion_id"] != "derived.co_funding"][0]
        self.assertEqual(criterion["result"], "needs_review")

    # 23
    def test_23_outdated_information_is_flagged(self):
        opportunity = self._opp(validity_status="outdated")
        filtered = OpportunityFilter({"validity_status": "outdated"}, queryset=Opportunity.objects.all())
        self.assertIn(opportunity, list(filtered.qs))

    # 24
    def test_24_persian_only_record_is_searchable(self):
        opportunity = self._opp(original_title="فرصت پژوهشی انرژی خورشیدی", original_language="fa")
        from search.engine import SearchEngine, parse_query

        result = SearchEngine().search(parse_query("انرژی خورشیدی"), Opportunity.objects.all(), [])
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [opportunity.pk])

    # 25
    def test_25_english_only_record_is_searchable(self):
        opportunity = self._opp(original_title="Solar energy research grant", original_language="en")
        from search.engine import SearchEngine, parse_query

        result = SearchEngine().search(parse_query("solar energy"), Opportunity.objects.all(), [])
        self.assertEqual([hit.obj.pk for hit in result["hits"]], [opportunity.pk])

    # 26
    def test_26_reviewed_translation_is_stored(self):
        opportunity = self._opp(original_language="en")
        Translation.objects.create(
            content_object=opportunity,
            source_language="en",
            target_language="fa",
            original_text="Energy",
            translated_text="انرژی",
            review_status="reviewed",
            reviewed_at=self.moment,
        )
        translation = opportunity.translations.get()
        self.assertEqual(translation.review_status, "reviewed")
        self.assertIsNotNone(translation.reviewed_at)

    # 27
    def test_27_parent_program_with_independent_topics(self):
        program = ResearchProgram.objects.create(slug="parent-program", name="Parent Program")
        ProgramTopic.objects.create(program=program, topic_code="T1", title="Topic One")
        ProgramTopic.objects.create(program=program, topic_code="T2", title="Topic Two")
        self.assertEqual(program.topics.count(), 2)

    # 28
    def test_28_multiple_rounds_of_a_program(self):
        program = ResearchProgram.objects.create(slug="multi-round", name="Multi Round")
        first = ProgramRound.objects.create(program=program, round_label="2025")
        ProgramRound.objects.create(program=program, round_label="2026", previous_round=first)
        self.assertEqual(program.rounds.count(), 2)
        self.assertEqual(program.rounds.get(round_label="2026").previous_round_id, first.pk)

    # 29
    def test_29_republication_from_multiple_sources_is_detected(self):
        first = self._opp(official_id="OFF-1", original_title="Solar Grant")
        second = self._opp(official_id="OFF-1", original_title="Solar Grant")
        self.assertIn(second, find_possible_duplicates(first))
        status = refresh_dedup_record(first)
        self.assertEqual(status, "possible_duplicate")
        self.assertTrue(DeduplicationRecord.objects.filter(opportunity=first).exists())

    # 30
    def test_30_nationality_condition(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="nationality",
            value={"allowed": ["IR"]},
            verification_status="verified",
            machine_evaluable=True,
        )
        compatible = EligibilityEngine().evaluate(opportunity, {"nationality": "IR"})
        mismatch = EligibilityEngine().evaluate(opportunity, {"nationality": "US"})
        self.assertEqual(compatible["criteria"][0]["result"], "compatible")
        self.assertEqual(mismatch["criteria"][0]["result"], "mismatch")

    # 31
    def test_31_residence_condition(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="residence",
            value={"allowed": ["IR"]},
            verification_status="verified",
            machine_evaluable=True,
        )
        result = EligibilityEngine().evaluate(opportunity, {"residence_country": "IR"})
        self.assertEqual(result["criteria"][0]["result"], "compatible")

    # 32
    def test_32_restricted_execution_country(self):
        opportunity = self._opp(iran_execution_status="not_allowed")
        result = EligibilityEngine().evaluate(opportunity, {"execution_country": "IR"})
        criterion = [c for c in result["criteria"] if c["criterion_id"] == "derived.execution_country"][0]
        self.assertEqual(criterion["result"], "mismatch")

    # 33
    def test_33_unknown_condition_requires_review(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity, criterion_type="applicant_type", unknown_status=True
        )
        result = EligibilityEngine().evaluate(opportunity, {"applicant_type": "student"})
        self.assertEqual(result["criteria"][0]["result"], "needs_review")

    # 34
    def test_34_suitable_for_students(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="applicant_type",
            value={"allowed": ["student"]},
            verification_status="verified",
            machine_evaluable=True,
        )
        student = EligibilityEngine().evaluate(opportunity, {"applicant_type": "student"})
        faculty = EligibilityEngine().evaluate(opportunity, {"applicant_type": "faculty"})
        self.assertEqual(student["criteria"][0]["result"], "compatible")
        self.assertEqual(faculty["criteria"][0]["result"], "mismatch")

    # 35
    def test_35_suitable_for_independent_researcher(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="applicant_type",
            value={"allowed": ["independent_researcher"]},
            verification_status="verified",
            machine_evaluable=True,
        )
        result = EligibilityEngine().evaluate(opportunity, {"applicant_type": "independent_researcher"})
        self.assertEqual(result["criteria"][0]["result"], "compatible")

    # 36
    def test_36_multiple_documents(self):
        opportunity = self._opp()
        Document.objects.create(content_object=opportunity, name="Guidelines")
        Document.objects.create(content_object=opportunity, name="Form")
        self.assertEqual(opportunity.documents.count(), 2)

    # 37
    def test_37_multiple_time_stages_pick_earliest_future(self):
        opportunity = self._opp(
            pre_registration_deadline=self.moment + timedelta(days=5),
            full_proposal_deadline=self.moment + timedelta(days=20),
        )
        with override_now(self.moment):
            next_deadline = compute_next_required_deadline(opportunity, future_only=True)
        self.assertEqual(next_deadline, opportunity.pre_registration_deadline)

    # 38
    def test_38_interdisciplinary_topics(self):
        opportunity = self._opp()
        first = Discipline.objects.create(code="PHY", name_fa="فیزیک", name_en="Physics")
        second = Discipline.objects.create(code="BIO", name_fa="زیست", name_en="Biology")
        OpportunityDiscipline.objects.create(opportunity=opportunity, discipline=first)
        OpportunityDiscipline.objects.create(opportunity=opportunity, discipline=second)
        filtered = OpportunityFilter({"discipline": str(second.pk)}, queryset=Opportunity.objects.all())
        self.assertIn(opportunity, list(filtered.qs))

    # 39
    def test_39_complex_collaboration_conditions(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="international_partner",
            value={"required": True},
            verification_status="verified",
            machine_evaluable=True,
        )
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="research_partner",
            value={"required": True},
            verification_status="verified",
            machine_evaluable=True,
        )
        result = EligibilityEngine().evaluate(opportunity, {})
        mandatory = [c for c in result["criteria"] if c["mandatory"]]
        self.assertTrue(all(c["result"] == "needs_review" for c in mandatory))

    # 40
    def test_40_multiple_sponsors(self):
        opportunity = self._opp()
        first = Organization.objects.create(name="Sponsor A")
        second = Organization.objects.create(name="Sponsor B")
        OpportunityOrganization.objects.create(opportunity=opportunity, organization=first, role="funder")
        OpportunityOrganization.objects.create(opportunity=opportunity, organization=second, role="funder")
        self.assertEqual(opportunity.organizations.count(), 2)

    # 41
    def test_41_multiple_eligible_countries(self):
        opportunity = self._opp()
        iran = Country.objects.create(iso_code="IR", iso3_code="IRN", name_fa="ایران", name_en="Iran")
        turkey = Country.objects.create(iso_code="TR", iso3_code="TUR", name_fa="ترکیه", name_en="Turkey")
        OpportunityCountry.objects.create(opportunity=opportunity, country=iran, role="eligible_applicant")
        OpportunityCountry.objects.create(opportunity=opportunity, country=turkey, role="eligible_applicant")
        result = EligibilityEngine().evaluate(opportunity, {"residence_country": "IR"})
        criterion = [c for c in result["criteria"] if c["criterion_id"] == "eligible_country"][0]
        self.assertEqual(sorted(criterion["required_value"]), ["IR", "TR"])

    # 42
    def test_42_international_partner_required(self):
        opportunity = self._opp()
        EligibilityCondition.objects.create(
            opportunity=opportunity,
            criterion_type="international_partner",
            value={"required": True},
            verification_status="verified",
            machine_evaluable=True,
        )
        unknown = EligibilityEngine().evaluate(opportunity, {})
        missing = EligibilityEngine().evaluate(opportunity, {"has_international_partner": False})
        self.assertEqual(unknown["criteria"][0]["result"], "needs_review")
        self.assertEqual(missing["criteria"][0]["result"], "mismatch")

    # 43
    def test_43_host_required(self):
        opportunity = self._opp(local_host_required=True)
        result = EligibilityEngine().evaluate(opportunity, {})
        criterion = [c for c in result["criteria"] if c["criterion_id"] == "requires_host"][0]
        self.assertEqual(criterion["result"], "needs_review")

    # 44
    def test_44_non_financial_support(self):
        opportunity = self._opp(support_types=["non_financial"], non_financial_support="Lab access")
        filtered = OpportunityFilter({"support_type": "non_financial"}, queryset=Opportunity.objects.all())
        self.assertIn(opportunity, list(filtered.qs))
        self.assertEqual(opportunity.non_financial_support, "Lab access")

    # 45
    def test_45_research_need_without_budget(self):
        need = ResearchNeed.objects.create(
            slug="need-no-budget",
            title="Need without budget",
            internal_id="need-no-budget",
            publication_status=PublicationStatus.PUBLISHED,
            funding_status="unknown",
            funding_information={},
        )
        response = self.client.get("/api/v1/needs/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["funding_information"], {})

    # 46
    def test_46_organization_with_multiple_roles(self):
        organization = Organization.objects.create(name="Multi Role Org")
        OrganizationRoleAssignment.objects.create(organization=organization, role="funder")
        OrganizationRoleAssignment.objects.create(organization=organization, role="host")
        self.assertEqual(organization.role_assignments.count(), 2)

    # 47
    def test_47_duplicate_suggestion_from_two_users(self):
        first = self.client.post(
            "/api/v1/submissions/opportunity-suggestions/",
            {"title": "Same suggestion", "consent": True},
            format="json",
        )
        other = get_user_model().objects.create_user(username="other-suggester")
        other_client = APIClient()
        other_client.force_authenticate(other)
        second = other_client.post(
            "/api/v1/submissions/opportunity-suggestions/",
            {"title": "Same suggestion", "consent": True},
            format="json",
        )
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 201)
        self.assertEqual(OpportunitySuggestion.objects.count(), 2)
        self.assertNotEqual(
            OpportunitySuggestion.objects.all()[0].tracking_id,
            OpportunitySuggestion.objects.all()[1].tracking_id,
        )

    # 48
    def test_48_valid_correction_request_is_tracked(self):
        opportunity = self._opp(original_title="Correct title")
        response = self.client.post(
            "/api/v1/corrections/",
            {
                "opportunity": str(opportunity.pk),
                "report_type": "wrong_title",
                "suggested_value": "Better title",
                "description": "Please fix",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        correction = CorrectionRequest.objects.get()
        self.assertEqual(correction.status, "received")
        opportunity.refresh_from_db()
        self.assertEqual(opportunity.original_title, "Correct title")

    # 49
    def test_49_data_deletion_request_is_recorded(self):
        response = self.client.post("/api/v1/me/data-deletion/", {"reason": "privacy"}, format="json")
        self.assertEqual(response.status_code, 202)
        self.assertIn("tracking_id", response.data)
        from audit.models import AuditLog

        self.assertTrue(AuditLog.objects.filter(action="data_deletion_request").exists())

    # 50
    def test_50_multiple_saved_searches_do_not_duplicate_notifications(self):
        from workspace.models import AlertRule, Notification, SavedSearch
        from workspace.notifications import notify_saved_searches_of_event

        opportunity = self._opp(original_title="Alpha research")
        for name in ("Search A", "Search B"):
            saved = SavedSearch.objects.create(user=self.user, name=name, query="Alpha")
            AlertRule.objects.create(
                user=self.user, saved_search=saved, event_types=["new_opportunity"], frequency="immediate"
            )
        self.assertEqual(notify_saved_searches_of_event("new_opportunity", opportunity), 1)
        self.assertEqual(Notification.objects.filter(user=self.user).count(), 1)
