from rest_framework import serializers

from sources.models import EvidenceItem

from .dates import compute_next_required_deadline, deadline_precision_warning, derive_acceptance_status
from .models import (
    Amendment,
    ChangeEvent,
    DateEvent,
    EligibilityCondition,
    FinancialInfo,
    Opportunity,
    OpportunityRevision,
)


class DateEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = DateEvent
        fields = [
            "id", "event_type", "label", "original_value", "normalized_value",
            "calendar", "timezone", "precision", "mandatory", "status", "evidence", "source_url",
        ]


class FinancialInfoSerializer(serializers.ModelSerializer):
    class Meta:
        model = FinancialInfo
        fields = "__all__"


class EligibilityConditionSerializer(serializers.ModelSerializer):
    class Meta:
        model = EligibilityCondition
        fields = [
            "id", "criterion_type", "criterion_title", "value", "mandatory",
            "verification_status", "original_text", "language", "notes",
            "machine_evaluable", "unknown_status",
        ]


class OrganizationLinkSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()
    name_fa = serializers.CharField()
    role = serializers.CharField()


class CountryLinkSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    iso_code = serializers.CharField()
    name_fa = serializers.CharField()
    name_en = serializers.CharField()
    role = serializers.CharField()


class DisciplineLinkSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    code = serializers.CharField()
    name_fa = serializers.CharField()
    name_en = serializers.CharField()
    is_primary = serializers.BooleanField()


class EvidenceItemSerializer(serializers.ModelSerializer):
    source_name = serializers.CharField(source="source.name", read_only=True)
    document_name = serializers.CharField(source="document.name", read_only=True)

    class Meta:
        model = EvidenceItem
        fields = [
            "id", "field_name", "source_name", "document_name", "source_url",
            "page_number", "section_number", "checked_at", "extraction_method",
            "verification_status", "notes",
        ]


class AmendmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Amendment
        fields = ["id", "title", "description", "url", "published_at"]


class ChangeEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChangeEvent
        fields = ["id", "event_type", "changed_field", "old_value", "new_value", "occurred_at", "version"]


class OpportunityListSerializer(serializers.ModelSerializer):
    derived_acceptance_status = serializers.SerializerMethodField()
    next_deadline = serializers.SerializerMethodField()
    discipline_names = serializers.SerializerMethodField()
    country_names = serializers.SerializerMethodField()
    organization_names = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            "id", "slug", "internal_id", "official_id", "record_type", "opportunity_type",
            "original_title", "original_language", "localized_titles", "short_title", "summary",
            "program_name", "program_round", "program_year", "call_code", "topic_code",
            "acceptance_status", "derived_acceptance_status", "validity_status", "is_extended",
            "has_amendment", "is_rolling", "currency", "minimum_amount", "maximum_amount",
            "fixed_amount", "support_types", "publication_date", "next_deadline",
            "discipline_names", "country_names", "organization_names",
            "iran_participation_status", "international_participation_allowed",
            "version",
        ]

    def get_derived_acceptance_status(self, obj) -> str:
        return derive_acceptance_status(obj)

    def get_next_deadline(self, obj) -> str | None:
        value = compute_next_required_deadline(obj, future_only=True)
        return value.isoformat() if value else None

    def get_discipline_names(self, obj) -> list[dict]:
        return [
            {"code": d.code, "name_fa": d.name_fa, "name_en": d.name_en}
            for d in obj.disciplines.all()
        ]

    def get_country_names(self, obj) -> list[dict]:
        return [
            {"iso_code": c.iso_code, "name_fa": c.name_fa, "name_en": c.name_en}
            for c in obj.countries.all()
        ]

    def get_organization_names(self, obj) -> list[dict]:
        return [{"id": o.id, "name": o.name, "name_fa": o.name_fa} for o in obj.organizations.all()]


class OpportunityDetailSerializer(OpportunityListSerializer):
    date_events = DateEventSerializer(many=True, read_only=True)
    financial_information = FinancialInfoSerializer(read_only=True)
    eligibility_criteria = EligibilityConditionSerializer(many=True, read_only=True)
    evidence_items = EvidenceItemSerializer(many=True, read_only=True)
    amendment_records = AmendmentSerializer(many=True, read_only=True)
    change_events = ChangeEventSerializer(many=True, read_only=True)
    organization_links_detail = serializers.SerializerMethodField()
    country_links_detail = serializers.SerializerMethodField()
    discipline_links_detail = serializers.SerializerMethodField()
    deadline_precision_warning = serializers.SerializerMethodField()

    class Meta(OpportunityListSerializer.Meta):
        fields = OpportunityListSerializer.Meta.fields + [
            "source_record_id", "reference_code", "program", "parent", "previous_round_ids",
            "next_round_ids", "alternative_identifiers", "canonical_record",
            "localized_summaries", "original_source_url", "localized_descriptions",
            "available_languages", "translation_type", "translation_status", "content_limitations",
            "background", "problem_statement", "research_need", "main_objective",
            "secondary_objectives", "research_questions", "expected_outputs", "expected_outcomes",
            "deliverables", "expected_impact", "scope", "excluded_topics", "research_type",
            "methodology", "technology_readiness_level", "classification_codes",
            "local_host_required", "physical_presence_required", "remote_participation_allowed",
            "geographic_restrictions", "geographic_notes", "eligibility_conditions",
            "eligibility_exceptions", "unknown_eligibility_items", "funding_mechanism",
            "original_currency_label", "per_project_minimum", "per_project_maximum",
            "total_program_budget", "annual_budget", "multi_year_budget", "amount_basis",
            "funding_duration", "number_of_awards", "co_funding_required", "co_funding_amount",
            "co_funding_percentage", "indirect_costs_allowed", "indirect_cost_rate",
            "eligible_costs", "ineligible_costs", "non_financial_support", "payment_method",
            "disbursement_schedule", "payment_restrictions", "financial_notes",
            "opening_date", "reopening_date", "registration_deadline", "pre_registration_deadline",
            "expression_of_interest_deadline", "short_proposal_deadline", "full_proposal_deadline",
            "final_submission_deadline", "previous_deadlines", "extension_date",
            "evaluation_date", "interview_date", "result_announcement_date", "project_start_date",
            "project_end_date", "project_duration", "project_duration_unit", "original_timezone",
            "original_calendar", "date_precision", "rolling_acceptance", "mandatory_pre_registration",
            "official_announcement_url", "official_program_url", "application_url", "registration_url",
            "guidelines_url", "application_form_url", "required_documents", "optional_documents",
            "submission_platform", "submission_instructions", "application_steps",
            "evaluation_process", "public_contact_information", "date_events",
            "financial_information", "eligibility_criteria", "evidence_items",
            "amendment_records", "change_events", "organization_links_detail",
            "country_links_detail", "discipline_links_detail", "deadline_precision_warning",
        ]

    def get_organization_links_detail(self, obj) -> list[dict]:
        return [
            {
                "id": link.organization_id,
                "name": link.organization.name,
                "name_fa": link.organization.name_fa,
                "role": link.role,
                "notes": link.notes,
            }
            for link in obj.organization_links.select_related("organization")
        ]

    def get_country_links_detail(self, obj) -> list[dict]:
        return [
            {
                "id": link.country_id,
                "iso_code": link.country.iso_code,
                "name_fa": link.country.name_fa,
                "name_en": link.country.name_en,
                "role": link.role,
                "notes": link.notes,
            }
            for link in obj.country_links.select_related("country")
        ]

    def get_discipline_links_detail(self, obj) -> list[dict]:
        return [
            {
                "id": link.discipline_id,
                "code": link.discipline.code,
                "name_fa": link.discipline.name_fa,
                "name_en": link.discipline.name_en,
                "is_primary": link.is_primary,
            }
            for link in obj.discipline_links.select_related("discipline")
        ]

    def get_deadline_precision_warning(self, obj) -> str | None:
        return deadline_precision_warning(obj)


class OpportunityWriteSerializer(serializers.ModelSerializer):
    """Editorial write serializer. Through-M2M relations and derived fields are read-only."""

    class Meta:
        model = Opportunity
        exclude = ["search_text", "last_updated_at"]
        read_only_fields = [
            "id", "created_at", "updated_at", "published_at", "first_seen_at",
            "organizations", "countries", "disciplines", "related_programs",
            "canonical_record", "parent",
            "publication_status", "review_status", "review_notes", "reviewer_reference",
            "last_reviewed_at", "version",
        ]

    def validate_slug(self, value):
        queryset = Opportunity.objects.filter(slug=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("An opportunity with this slug already exists.")
        return value

    def _validate_url(self, value):
        from common.validators import validate_public_url

        return validate_public_url(value)

    validate_original_source_url = _validate_url
    validate_official_announcement_url = _validate_url
    validate_official_program_url = _validate_url
    validate_application_url = _validate_url
    validate_registration_url = _validate_url
    validate_guidelines_url = _validate_url
    validate_application_form_url = _validate_url
    validate_faq_url = _validate_url

    def validate(self, attrs):
        minimum = attrs.get("minimum_amount", getattr(self.instance, "minimum_amount", None))
        maximum = attrs.get("maximum_amount", getattr(self.instance, "maximum_amount", None))
        if minimum is not None and maximum is not None and minimum > maximum:
            raise serializers.ValidationError(
                {"minimum_amount": "Minimum amount cannot exceed the maximum amount."}
            )
        return attrs


class OpportunityRevisionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpportunityRevision
        fields = [
            "id", "opportunity", "payload", "status", "base_version",
            "created_by", "reviewed_by", "review_notes", "reviewed_at",
            "published_at", "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "opportunity", "status", "base_version", "created_by",
            "reviewed_by", "review_notes", "reviewed_at", "published_at",
            "created_at", "updated_at",
        ]
