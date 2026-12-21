from rest_framework import serializers

from common.validators import validate_public_url

from .models import Source


class SourcePublicSerializer(serializers.ModelSerializer):
    country_name_fa = serializers.CharField(source="country.name_fa", read_only=True)
    country_name_en = serializers.CharField(source="country.name_en", read_only=True)

    class Meta:
        model = Source
        fields = [
            "id", "name", "owner", "short_name", "country", "country_name_fa", "country_name_en",
            "language", "base_url", "listing_url", "data_category", "opportunity_types",
            "coverage_status", "description", "last_successful_check_at", "last_failed_check_at",
            "status",
        ]


class SourceEditorialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Source
        fields = "__all__"

    def validate_base_url(self, value):
        return validate_public_url(value)

    def validate_listing_url(self, value):
        return validate_public_url(value)
