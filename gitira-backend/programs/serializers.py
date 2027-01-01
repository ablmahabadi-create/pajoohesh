from rest_framework import serializers

from .models import FundedProject, ProgramRound, ProgramTopic, ResearchProgram


class ProgramTopicSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProgramTopic
        fields = [
            "id", "topic_code", "title", "description", "individual_budget", "currency",
            "independent_eligibility", "individual_deadline", "application_url", "documents",
            "relationship_to_parent_program", "main_discipline",
        ]


class ProgramRoundSerializer(serializers.ModelSerializer):
    topics = ProgramTopicSerializer(many=True, read_only=True)

    class Meta:
        model = ProgramRound
        fields = [
            "id", "round_label", "program_year", "description", "objectives",
            "opening_date", "deadline", "announcement_date", "total_round_budget",
            "currency", "previous_round", "official_url", "publication_status", "topics",
        ]


class ResearchProgramSerializer(serializers.ModelSerializer):
    sponsors = serializers.SerializerMethodField()
    rounds = ProgramRoundSerializer(many=True, read_only=True)
    topics = ProgramTopicSerializer(many=True, read_only=True)

    class Meta:
        model = ResearchProgram
        fields = [
            "id", "slug", "name", "original_name", "short_name", "localized_names",
            "official_id", "description", "objectives", "program_year", "program_round",
            "total_program_budget", "currency", "original_currency_label", "general_dates",
            "general_eligibility", "general_documents", "parent_program", "sponsors",
            "main_discipline", "official_program_url", "validity_status",
            "publication_status", "rounds", "topics",
        ]

    def get_sponsors(self, obj) -> list[dict]:
        return [
            {"id": org.id, "name": org.name, "name_fa": org.name_fa}
            for org in obj.sponsor_organizations.all()
        ]


class FundedProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = FundedProject
        fields = [
            "id", "title", "original_title", "original_language", "localized_titles",
            "program", "organization", "country", "main_discipline", "summary",
            "principal_investigator", "funded_amount", "currency", "start_date", "end_date",
            "source_url", "publication_status",
        ]
