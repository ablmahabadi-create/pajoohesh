from rest_framework import serializers

from .models import Country


class CountrySerializer(serializers.ModelSerializer):
    class Meta:
        model = Country
        fields = [
            "id", "iso_code", "iso3_code", "name_fa", "name_en", "original_name",
            "region", "continent", "aliases", "is_active",
        ]
