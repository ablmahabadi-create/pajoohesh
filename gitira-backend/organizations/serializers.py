from rest_framework import serializers

from common.validators import validate_public_url

from .models import Organization, OrganizationRoleAssignment


class OrganizationRoleAssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganizationRoleAssignment
        fields = ["role", "notes"]


class OrganizationSerializer(serializers.ModelSerializer):
    roles = OrganizationRoleAssignmentSerializer(source="role_assignments", many=True, read_only=True)
    research_fields = serializers.SerializerMethodField()
    country_name_fa = serializers.CharField(source="country.name_fa", read_only=True)
    country_name_en = serializers.CharField(source="country.name_en", read_only=True)
    country_iso = serializers.CharField(source="country.iso_code", read_only=True)

    class Meta:
        model = Organization
        fields = [
            "id", "name", "original_name", "name_fa", "name_en", "short_name", "aliases",
            "organization_type", "country", "country_name_fa", "country_name_en", "country_iso",
            "city", "description", "localized_descriptions", "official_website", "languages",
            "public_contact_information", "logo_url", "support_types", "research_fields",
            "information_validity_status", "last_updated_at", "roles",
        ]

    def get_research_fields(self, obj) -> list[dict]:
        return [
            {"code": d.code, "name_fa": d.name_fa, "name_en": d.name_en}
            for d in obj.research_fields.all()
        ]

    def validate_official_website(self, value):
        return validate_public_url(value)
