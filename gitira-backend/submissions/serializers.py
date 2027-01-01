from rest_framework import serializers

from common.validators import validate_public_url, validate_public_url_list

from .models import ContactMessage, CorrectionRequest, OpportunitySuggestion, RecordSuggestion


class OpportunitySuggestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpportunitySuggestion
        fields = [
            "id", "tracking_id", "title", "original_title", "original_language",
            "localized_titles", "summary", "background", "problem_statement", "main_objective",
            "research_questions", "expected_outputs", "organization_names", "organization_roles",
            "country_codes", "main_discipline", "discipline_names", "keywords",
            "applicant_types", "academic_degrees", "career_stages", "geographic_restrictions",
            "support_types", "currency", "minimum_amount", "maximum_amount", "funding_notes",
            "opening_date", "deadline", "deadline_notes", "official_url", "application_url",
            "required_documents", "document_urls", "evidence_url", "notes", "consent",
            "submitter_name", "submitter_email", "status", "created_at",
        ]
        read_only_fields = ["id", "tracking_id", "status", "created_at"]

    def validate_consent(self, value):
        if not value:
            raise serializers.ValidationError("Consent is required to submit a suggestion.")
        return value

    def validate_official_url(self, value):
        return validate_public_url(value)

    def validate_application_url(self, value):
        return validate_public_url(value)

    def validate_evidence_url(self, value):
        return validate_public_url(value)

    def validate_document_urls(self, value):
        return validate_public_url_list(value)


class SuggestionStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpportunitySuggestion
        fields = ["tracking_id", "title", "status", "created_at"]


class CorrectionRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = CorrectionRequest
        fields = [
            "id", "tracking_id", "opportunity", "conference", "report_type", "field_name", "current_value",
            "suggested_value", "description", "evidence_url", "submitter_name", "submitter_email",
            "status", "created_at", "reviewed_at", "resolution", "resolution_reason",
        ]
        read_only_fields = [
            "id", "tracking_id", "status", "created_at", "reviewed_at", "resolution", "resolution_reason",
        ]

    def validate_evidence_url(self, value):
        return validate_public_url(value)


class CorrectionStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = CorrectionRequest
        fields = ["tracking_id", "report_type", "status", "created_at", "resolution"]


class RecordSuggestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecordSuggestion
        fields = [
            "id", "tracking_id", "kind", "title", "url", "description", "details",
            "evidence_url", "submitter_name", "submitter_email", "consent", "status", "created_at",
        ]
        read_only_fields = ["id", "tracking_id", "status", "created_at"]

    def validate_consent(self, value):
        if not value:
            raise serializers.ValidationError("Consent is required to submit this suggestion.")
        return value

    def validate_url(self, value):
        return validate_public_url(value) if value else value

    def validate_evidence_url(self, value):
        return validate_public_url(value) if value else value

    def validate_title(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError("Title is too short.")
        return value

    def validate_description(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError("Description is too short.")
        return value


class RecordSuggestionStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecordSuggestion
        fields = ["tracking_id", "kind", "title", "status", "created_at"]


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "email", "subject", "category", "message", "consent", "status", "created_at"]
        read_only_fields = ["id", "status", "created_at"]

    def validate_consent(self, value):
        if not value:
            raise serializers.ValidationError("Consent is required to send a message.")
        return value
