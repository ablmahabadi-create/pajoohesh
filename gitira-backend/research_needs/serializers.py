from rest_framework import serializers

from .models import ResearchNeed


class ResearchNeedSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(source="organization.name", read_only=True)
    country_name_fa = serializers.CharField(source="country.name_fa", read_only=True)
    country_name_en = serializers.CharField(source="country.name_en", read_only=True)
    main_discipline_name = serializers.CharField(source="main_discipline.name_fa", read_only=True)

    class Meta:
        model = ResearchNeed
        fields = [
            "id", "slug", "internal_id", "title", "original_title", "original_language",
            "localized_titles", "short_title", "official_id",
            "organization", "organization_name", "country", "country_name_fa", "country_name_en",
            "summary", "problem_statement", "background", "necessity", "main_objective",
            "research_questions", "expected_results", "expected_outputs", "applications_of_results",
            "main_discipline", "main_discipline_name", "keywords", "required_research_type",
            "priority", "suitable_for_masters", "suitable_for_phd", "collaboration_proposal_allowed",
            "desired_applicant_types", "required_degree", "career_stage",
            "funding_status", "funding_information", "deadline", "publication_date",
            "last_reviewed_at", "expression_of_interest_url", "public_contact",
            "validity_status", "publication_status", "is_actionable",
        ]
