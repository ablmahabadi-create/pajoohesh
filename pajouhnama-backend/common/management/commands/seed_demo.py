"""Load clearly-labelled DEMO data for local development and tests.

All records are explicitly marked as demonstration data (``data_provenance.demo``
or a ``demo-`` slug/title prefix) and must never be presented as real or verified
information.

Demo user accounts are only created when ``DEBUG`` is enabled, and their passwords
come from ``DEMO_*_PASSWORD`` environment variables or a randomly generated value
that is printed once. They are never hard-coded.
"""

from __future__ import annotations

import secrets
import os
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.contenttypes.models import ContentType
from django.core.management.base import BaseCommand
from django.utils import timezone

from common.choices import (
    AcceptanceStatus,
    CorrectionType,
    DatePrecision,
    OpportunityType,
    PublicationStatus,
    RelationshipType,
    SubmissionStatus,
    SupportType,
    ValidityStatus,
)
from common.normalization import normalize_for_search
from disciplines.models import Discipline
from geography.models import Country
from opportunities.models import (
    DateEvent,
    EligibilityCondition,
    FinancialInfo,
    Opportunity,
    OpportunityCountry,
    OpportunityDiscipline,
    OpportunityKeyword,
    OpportunityOrganization,
)
from organizations.models import Organization, OrganizationRoleAssignment
from programs.models import FundedProject, ProgramRound, ProgramTopic, ResearchProgram
from research_needs.models import ResearchNeed
from search.glossary import default_glossary_data, related_concept_links
from search.models import GlossaryConcept, GlossaryTerm, TermRelation
from sources.models import Source, Translation
from submissions.models import CorrectionRequest

User = get_user_model()

GROUPS = ["Super Admin", "Admin", "Editor", "Reviewer", "Source Manager", "Support"]
DEMO_SLUG_PREFIX = "demo-"


class Command(BaseCommand):
    help = "Load demonstration data (clearly marked as demo)."

    def add_arguments(self, parser):
        parser.add_argument("--no-users", action="store_true", help="Skip demo user creation.")

    def handle(self, *args, **options):
        self.base = timezone.now()
        self.groups = self._groups()
        countries = self._countries()
        disciplines = self._disciplines()
        sources = self._sources()
        organizations = self._organizations(countries, disciplines, sources)
        programs = self._programs(organizations, sources, disciplines)
        self._glossary()
        opportunities = self._opportunities(countries, disciplines, organizations, programs)
        self._needs(countries, disciplines, organizations, sources)
        self._funded_projects(programs, organizations, countries)
        self._translations(opportunities)
        self._corrections(opportunities)
        if not options["no_users"]:
            self._users(disciplines, countries)
        self.stdout.write(
            self.style.SUCCESS("Demo data loaded. All records are marked as demonstration data.")
        )

    # ----------------------------------------------------------------- groups
    def _groups(self):
        return {name: Group.objects.get_or_create(name=name)[0] for name in GROUPS}

    # -------------------------------------------------------------- countries
    def _countries(self):
        data = [
            ("IR", "IRN", "ایران", "Iran", "Asia", "Asia"),
            ("DE", "DEU", "آلمان", "Germany", "Europe", "Europe"),
            ("US", "USA", "ایالات متحده آمریکا", "United States", "Americas", "North America"),
            ("GB", "GBR", "بریتانیا", "United Kingdom", "Europe", "Europe"),
            ("CA", "CAN", "کانادا", "Canada", "Americas", "North America"),
            ("PS", "PSE", "فلسطین", "Palestine", "Asia", "Asia"),
            ("JP", "JPN", "ژاپن", "Japan", "Asia", "Asia"),
        ]
        result = {}
        for iso, iso3, fa, en, region, continent in data:
            country, _ = Country.objects.update_or_create(
                iso_code=iso,
                defaults={
                    "iso3_code": iso3, "name_fa": fa, "name_en": en,
                    "region": region, "continent": continent, "aliases": [],
                },
            )
            country.refresh_search_text()
            result[iso] = country
        return result

    # ------------------------------------------------------------- disciplines
    def _disciplines(self):
        roots = [
            ("EDU", "علوم تربیتی", "Educational Sciences"),
            ("CS", "علوم رایانه", "Computer Science"),
            ("ENE", "انرژی", "Energy"),
            ("ENV", "علوم محیطی", "Environmental Sciences"),
            ("BIO", "زیست‌فناوری", "Biotechnology"),
            ("MED", "علوم پزشکی", "Medical Sciences"),
        ]
        result = {}
        for code, fa, en in roots:
            discipline, _ = Discipline.objects.update_or_create(
                code=code, defaults={"name_fa": fa, "name_en": en, "aliases": []}
            )
            discipline.refresh_search_text()
            result[code] = discipline
        children = [
            ("EDU-RE", "تربیت دینی", "Religious Education", "EDU"),
            ("EDU-ME", "تربیت اخلاقی", "Moral Education", "EDU"),
            ("CS-AI", "هوش مصنوعی", "Artificial Intelligence", "CS"),
            ("CS-ML", "یادگیری ماشین", "Machine Learning", "CS"),
            ("ENE-RE", "انرژی تجدیدپذیر", "Renewable Energy", "ENE"),
            ("ENV-CC", "تغییر اقلیم", "Climate Change", "ENV"),
        ]
        for code, fa, en, parent in children:
            discipline, _ = Discipline.objects.update_or_create(
                code=code,
                defaults={"name_fa": fa, "name_en": en, "parent": result[parent], "aliases": []},
            )
            discipline.refresh_search_text()
            result[code] = discipline
        return result

    # ----------------------------------------------------------------- sources
    def _sources(self):
        data = [
            {"name": "Demo Grants Portal", "owner": "Demo Foundation", "short_name": "DGP",
             "base_url": "https://example.org/grants", "data_category": "grants",
             "public_visibility": True, "language": "en"},
            {"name": "Demo Persian Opportunities Portal", "owner": "Demo Foundation", "short_name": "PNF",
             "base_url": "https://example.org/fa", "data_category": "opportunities",
             "public_visibility": True, "language": "fa"},
            {"name": "Demo Research Needs Registry", "owner": "Demo Ministry", "short_name": "DRN",
             "base_url": "https://example.org/needs", "data_category": "needs",
             "public_visibility": True, "language": "en"},
        ]
        result = {}
        for item in data:
            source, _ = Source.objects.update_or_create(name=item["name"], defaults=item)
            source.refresh_search_text()
            result[item["short_name"]] = source
        return result

    # ----------------------------------------------------------- organizations
    def _organizations(self, countries, disciplines, sources):
        data = [
            {"name": "Demo Science Foundation", "name_fa": "بنیاد علوم نمونه",
             "name_en": "Demo Science Foundation", "short_name": "DSF", "country": "DE",
             "roles": ["funder", "program_manager"]},
            {"name": "Demo Ministry of Research", "name_fa": "وزارت پژوهش نمونه",
             "name_en": "Demo Ministry of Research", "short_name": "DMR", "country": "IR",
             "roles": ["commissioner", "application_receiver"]},
            {"name": "Demo International Trust", "name_fa": "صندوق بین‌المللی نمونه",
             "name_en": "Demo International Trust", "short_name": "DIT", "country": "GB",
             "roles": ["funder"]},
            {"name": "Demo University", "name_fa": "دانشگاه نمونه",
             "name_en": "Demo University", "short_name": "DU", "country": "CA",
             "roles": ["host"]},
        ]
        result = {}
        for item in data:
            item = dict(item)
            roles = item.pop("roles")
            country = countries[item.pop("country")]
            org, _ = Organization.objects.update_or_create(
                name=item["name"], defaults={**item, "country": country}
            )
            for role in roles:
                OrganizationRoleAssignment.objects.get_or_create(organization=org, role=role)
            org.research_fields.set(disciplines.values())
            org.source_ids.set(sources.values())
            org.refresh_search_text()
            result[item["short_name"]] = org
        return result

    # --------------------------------------------------------------- programs
    def _programs(self, organizations, sources, disciplines):
        program, _ = ResearchProgram.objects.update_or_create(
            slug="demo-religious-education-programme",
            defaults={
                "name": "Demo Religious Education Programme",
                "original_name": "Demo Religious Education Programme",
                "localized_names": {"fa": "برنامه نمونه تربیت دینی", "en": "Demo Religious Education Programme"},
                "description": "DEMO ONLY. A programme funding religious education research.",
                "program_year": self.base.year,
                "program_round": "Round 3",
                "total_program_budget": Decimal("5000000.00"),
                "currency": "EUR",
                "publication_status": PublicationStatus.PUBLISHED,
                "validity_status": ValidityStatus.VERIFIED,
            },
        )
        program.sponsor_organizations.set([organizations["DSF"]])
        program.sources.set(sources.values())
        program.main_discipline = disciplines["EDU-RE"]
        program.save()
        program.refresh_search_text()

        for label, year in [("Round 2", self.base.year - 1), ("Round 3", self.base.year)]:
            ProgramRound.objects.update_or_create(
                program=program, round_label=label, program_year=year,
                defaults={"deadline": self.base + timedelta(days=30)},
            )
        ProgramTopic.objects.update_or_create(
            program=program, topic_code="RE-01",
            defaults={
                "title": "Religious Education in the Digital Age",
                "description": "DEMO ONLY topic.",
                "individual_budget": Decimal("120000.00"),
                "currency": "EUR",
                "individual_deadline": self.base + timedelta(days=30),
                "main_discipline": disciplines["EDU-RE"],
                "relationship_to_parent_program": "Independent topic under the parent programme.",
            },
        )
        return {"religious": program}

    # --------------------------------------------------------------- glossary
    def _glossary(self):
        for item in default_glossary_data():
            concept, _ = GlossaryConcept.objects.update_or_create(
                slug=item["slug"],
                defaults={"name_fa": item["name_fa"], "name_en": item["name_en"]},
            )
            GlossaryTerm.objects.update_or_create(
                concept=concept, term=item["name_fa"], language="fa",
                defaults={"relationship_type": RelationshipType.EXACT_EQUIVALENT, "expand_by_default": True},
            )
            GlossaryTerm.objects.update_or_create(
                concept=concept, term=item["name_en"], language="en",
                defaults={"relationship_type": RelationshipType.EXACT_EQUIVALENT, "expand_by_default": True},
            )
            for term, language, expand in item["synonyms"]:
                GlossaryTerm.objects.update_or_create(
                    concept=concept, term=term, language=language,
                    defaults={"relationship_type": RelationshipType.SYNONYM, "expand_by_default": expand},
                )
        for left, right in related_concept_links():
            left_term = GlossaryTerm.objects.filter(normalized_term=normalize_for_search(left)).first()
            right_term = GlossaryTerm.objects.filter(normalized_term=normalize_for_search(right)).first()
            if left_term and right_term:
                TermRelation.objects.get_or_create(
                    from_term=left_term, to_term=right_term,
                    relationship_type=RelationshipType.RELATED_CONCEPT,
                    defaults={"expand_by_default": False},
                )

    # ---------------------------------------------------------- opportunities
    def _opportunities(self, countries, disciplines, organizations, programs):
        result = {}

        def build(slug, internal_id, **kwargs):
            defaults = {
                "data_provenance": {"demo": True, "note": "DEMO DATA — not verified."},
                "publication_status": PublicationStatus.PUBLISHED,
                "publication_date": self.base.date(),
            }
            defaults.update(kwargs)
            return Opportunity.objects.update_or_create(
                slug=slug, defaults={"internal_id": internal_id, **defaults}
            )[0]

        religious = build(
            "demo-religious-education-digital-age",
            "OPP-DEMO-001",
            original_title="Religious Education in the Digital Age",
            original_language="en",
            localized_titles={"fa": "تربیت دینی در عصر دیجیتال", "en": "Religious Education in the Digital Age"},
            opportunity_type=OpportunityType.THEMATIC_GRANT,
            summary="DEMO DATA. Grants for research on religious education and digital media.",
            main_objective="Study how digital media shapes religious education.",
            program_name="Demo Religious Education Programme",
            acceptance_status=AcceptanceStatus.OPEN,
            next_required_deadline=self.base + timedelta(days=21),
            full_proposal_deadline=self.base + timedelta(days=21),
            currency="EUR",
            minimum_amount=Decimal("10000.00"),
            maximum_amount=Decimal("120000.00"),
            support_types=[SupportType.GRANT],
            co_funding_required=False,
            international_participation_allowed=True,
            validity_status=ValidityStatus.VERIFIED,
            date_precision=DatePrecision.EXACT,
            main_discipline=disciplines["EDU-RE"],
            program=programs["religious"],
        )
        self._keywords(religious, [("Religious Education", "en"), ("تربیت دینی", "fa")])
        self._link(religious, disciplines["EDU-RE"], countries["DE"], organizations["DSF"])
        result["religious"] = religious

        moral = build(
            "demo-moral-education-ethics",
            "OPP-DEMO-002",
            original_title="Moral Education and Ethics Curriculum",
            original_language="en",
            localized_titles={"fa": "تربیت اخلاقی و برنامه درسی", "en": "Moral Education and Ethics Curriculum"},
            opportunity_type=OpportunityType.OPEN_GRANT,
            summary="DEMO DATA. Funding for moral education curriculum research.",
            main_objective="Improve moral education curricula.",
            program_name="Demo Moral Education Fund",
            acceptance_status=AcceptanceStatus.OPEN,
            next_required_deadline=self.base + timedelta(days=45),
            currency="GBP",
            minimum_amount=Decimal("5000.00"),
            maximum_amount=Decimal("40000.00"),
            support_types=[SupportType.GRANT],
            validity_status=ValidityStatus.VERIFIED,
            main_discipline=disciplines["EDU-ME"],
        )
        self._keywords(moral, [("Moral Education", "en"), ("تربیت اخلاقی", "fa")])
        self._link(moral, disciplines["EDU-ME"], countries["GB"], organizations["DIT"])
        result["moral"] = moral

        unknown_amount = build(
            "demo-unknown-amount", "OPP-DEMO-003",
            original_title="Open Research Grant with Unannounced Amount",
            original_language="en", opportunity_type=OpportunityType.OPEN_GRANT,
            summary="DEMO DATA. The funding amount is not announced.",
            acceptance_status=AcceptanceStatus.OPEN,
            next_required_deadline=self.base + timedelta(days=10),
            currency="USD", support_types=[SupportType.GRANT],
            validity_status=ValidityStatus.NEEDS_REVIEW,
        )
        self._link(unknown_amount, disciplines["CS-AI"], countries["US"], organizations["DSF"])
        result["unknown_amount"] = unknown_amount

        zero_amount = build(
            "demo-zero-amount", "OPP-DEMO-004",
            original_title="Non-financial Support Programme (zero cash)",
            original_language="en", opportunity_type=OpportunityType.NON_FINANCIAL_SUPPORT,
            summary="DEMO DATA. Explicitly zero cash support; non-financial support provided.",
            acceptance_status=AcceptanceStatus.ROLLING, rolling_acceptance=True,
            fixed_amount=Decimal("0.00"), currency="USD",
            support_types=[SupportType.NON_FINANCIAL],
        )
        self._link(zero_amount, disciplines["CS"], countries["US"], organizations["DSF"])
        result["zero_amount"] = zero_amount

        program_budget_only = build(
            "demo-program-budget-only", "OPP-DEMO-005",
            original_title="Climate Change Research Programme (round budget only)",
            original_language="en", opportunity_type=OpportunityType.THEMATIC_GRANT,
            summary="DEMO DATA. Only the total programme budget is announced.",
            acceptance_status=AcceptanceStatus.UPCOMING,
            opening_date=(self.base + timedelta(days=20)).date(),
            total_program_budget=Decimal("2000000.00"), currency="EUR",
            support_types=[SupportType.GRANT],
        )
        self._link(program_budget_only, disciplines["ENV-CC"], countries["DE"], organizations["DSF"])
        result["program_budget_only"] = program_budget_only

        extended = build(
            "demo-extended-conflicting", "OPP-DEMO-006",
            original_title="Renewable Energy Call (extended, conflicting data)",
            original_language="en", opportunity_type=OpportunityType.RFP,
            summary="DEMO DATA. Deadline was extended and sources disagree.",
            acceptance_status=AcceptanceStatus.OPEN, is_extended=True,
            next_required_deadline=self.base + timedelta(days=7),
            full_proposal_deadline=self.base + timedelta(days=7),
            extension_date=(self.base + timedelta(days=7)).date(),
            currency="EUR", minimum_amount=Decimal("50000.00"), maximum_amount=Decimal("300000.00"),
            conflicting_values={"maximum_amount": ["300000", "250000"]},
            unverified_fields=["maximum_amount"],
            validity_status=ValidityStatus.CONFLICTING,
        )
        self._keywords(extended, [("Renewable Energy", "en")])
        self._link(extended, disciplines["ENE-RE"], countries["DE"], organizations["DSF"])
        result["extended"] = extended

        national = build(
            "demo-national-host-required", "OPP-DEMO-007",
            original_title="National Grant Requiring a Local Host",
            original_language="fa",
            localized_titles={"fa": "گرنت ملی با الزام میزبان داخلی", "en": "National Grant Requiring a Local Host"},
            opportunity_type=OpportunityType.COMMISSIONED_RESEARCH,
            summary="DEMO DATA. Open to all nationalities but requires a host in Germany.",
            acceptance_status=AcceptanceStatus.OPEN,
            next_required_deadline=self.base + timedelta(days=14),
            local_host_required=True, physical_presence_required=True,
            currency="EUR", support_types=[SupportType.RESEARCH_CONTRACT],
        )
        EligibilityCondition.objects.update_or_create(
            opportunity=national, criterion_type="requires_host",
            defaults={
                "criterion_title": "Local host in Germany",
                "value": {"required": True, "countries": ["DE"]},
                "mandatory": True,
                "machine_evaluable": True,
            },
        )
        self._link(national, disciplines["MED"], countries["DE"], organizations["DSF"])
        result["national"] = national

        cancelled = build(
            "demo-cancelled", "OPP-DEMO-008",
            original_title="Cancelled Artificial Intelligence Call",
            original_language="en", opportunity_type=OpportunityType.INNOVATION_CHALLENGE,
            summary="DEMO DATA. This call was cancelled.",
            acceptance_status=AcceptanceStatus.CANCELLED, is_cancelled=True, is_actionable=False,
            validity_status=ValidityStatus.OUTDATED,
        )
        self._keywords(cancelled, [("Artificial Intelligence", "en"), ("AI", "en")])
        self._link(cancelled, disciplines["CS-AI"], countries["US"], organizations["DSF"])
        result["cancelled"] = cancelled

        DateEvent.objects.update_or_create(
            opportunity=religious, event_type="publication", normalized_value=self.base,
            defaults={"label": "Publication", "precision": DatePrecision.EXACT},
        )
        FinancialInfo.objects.update_or_create(
            opportunity=religious,
            defaults={
                "currency": "EUR", "minimum_amount": Decimal("10000.00"),
                "maximum_amount": Decimal("120000.00"), "support_types": [SupportType.GRANT],
            },
        )
        return result

    def _keywords(self, opportunity, pairs):
        for keyword, language in pairs:
            OpportunityKeyword.objects.update_or_create(
                opportunity=opportunity, keyword=keyword, language=language,
                defaults={"normalized_keyword": normalize_for_search(keyword)},
            )
        opportunity.refresh_search_text()

    def _link(self, opportunity, discipline, country, organization):
        OpportunityDiscipline.objects.update_or_create(
            opportunity=opportunity, discipline=discipline, defaults={"is_primary": True}
        )
        OpportunityCountry.objects.update_or_create(
            opportunity=opportunity, country=country, role="sponsor", defaults={"notes": "DEMO"}
        )
        OpportunityOrganization.objects.update_or_create(
            opportunity=opportunity, organization=organization, role="funder", defaults={"notes": "DEMO"}
        )
        opportunity.refresh_search_text()

    # ------------------------------------------------------------ research needs
    def _needs(self, countries, disciplines, organizations, sources):
        need, _ = ResearchNeed.objects.update_or_create(
            slug="demo-need-without-funding",
            defaults={
                "internal_id": "NEED-DEMO-001",
                "title": "نیاز پژوهشی نمونه بدون بودجه اعلام‌شده",
                "original_title": "Demo Research Need Without Announced Funding",
                "original_language": "fa",
                "localized_titles": {"fa": "نیاز پژوهشی نمونه بدون بودجه اعلام‌شده",
                                     "en": "Demo Research Need Without Announced Funding"},
                "organization": organizations["DMR"],
                "country": countries["IR"],
                "primary_source": sources["DRN"],
                "summary": "DEMO DATA. A research need with no announced funding.",
                "problem_statement": "DEMO ONLY.",
                "main_objective": "Identify the research gap.",
                "main_discipline": disciplines["EDU"],
                "keywords": ["نیاز پژوهشی", "research need"],
                "suitable_for_phd": True,
                "collaboration_proposal_allowed": True,
                "funding_status": "not_announced",
                "publication_status": PublicationStatus.PUBLISHED,
                "publication_date": self.base.date(),
                "validity_status": ValidityStatus.VERIFIED,
            },
        )
        need.refresh_search_text()

    def _funded_projects(self, programs, organizations, countries):
        FundedProject.objects.update_or_create(
            title="DEMO Funded Project: Digital Religious Education",
            defaults={
                "program": programs["religious"], "organization": organizations["DSF"],
                "country": countries["DE"], "summary": "DEMO DATA.",
                "funded_amount": Decimal("95000.00"), "currency": "EUR",
                "publication_status": PublicationStatus.PUBLISHED,
            },
        )

    def _translations(self, opportunities):
        opportunity = opportunities["religious"]
        Translation.objects.update_or_create(
            content_type=ContentType.objects.get_for_model(Opportunity),
            object_id=opportunity.pk,
            source_language="en",
            target_language="fa",
            original_text="Religious Education in the Digital Age",
            defaults={
                "translated_text": "تربیت دینی در عصر دیجیتال",
                "translation_type": "reviewed",
                "review_status": "approved",
            },
        )

    def _corrections(self, opportunities):
        CorrectionRequest.objects.update_or_create(
            report_type=CorrectionType.WRONG_DEADLINE,
            opportunity=opportunities["extended"],
            defaults={
                "field_name": "full_proposal_deadline",
                "current_value": str(opportunities["extended"].full_proposal_deadline),
                "suggested_value": str(self.base + timedelta(days=14)),
                "description": "DEMO DATA correction request.",
                "status": SubmissionStatus.RECEIVED,
            },
        )

    def _users(self, disciplines, countries):
        if not settings.DEBUG:
            self.stdout.write(
                self.style.WARNING(
                    "DEBUG is disabled: demo user accounts were NOT created (refusing to "
                    "create privileged accounts outside development)."
                )
            )
            return

        accounts = [
            ("demo_admin", {"is_staff": True, "is_superuser": True}, "DEMO_ADMIN_PASSWORD",
             ["Super Admin", "Admin"]),
            ("demo_editor", {}, "DEMO_EDITOR_PASSWORD", ["Editor", "Reviewer"]),
            ("demo_researcher", {}, "DEMO_RESEARCHER_PASSWORD", []),
        ]
        for username, extra, env_key, group_names in accounts:
            user, created = User.objects.get_or_create(
                username=username, defaults={"email": f"{username}@example.org", **extra}
            )
            if created:
                password = os.getenv(env_key) or secrets.token_urlsafe(12)
                user.set_password(password)
                user.save()
                self.stdout.write(
                    self.style.WARNING(
                        f"Created demo user '{username}'. "
                        + (f"Password came from {env_key}." if os.getenv(env_key)
                           else f"Generated one-time password: {password}")
                    )
                )
            if group_names:
                user.groups.add(*[self.groups[name] for name in group_names])

        researcher = User.objects.get(username="demo_researcher")
        from accounts.models import UserPreferences, UserProfile

        profile, _ = UserProfile.objects.get_or_create(user=researcher)
        profile.first_name = "Demo"
        profile.last_name = "Researcher"
        profile.display_name = "پژوهشگر نمونه"
        profile.residence_country = countries["IR"]
        profile.nationality = countries["IR"]
        profile.main_discipline = disciplines["EDU-RE"]
        profile.save()
        UserPreferences.objects.get_or_create(user=researcher)
