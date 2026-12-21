from rest_framework import serializers

from .models import Discipline


class DisciplineSerializer(serializers.ModelSerializer):
    parent_code = serializers.CharField(source="parent.code", read_only=True)
    parent_name_fa = serializers.CharField(source="parent.name_fa", read_only=True)

    class Meta:
        model = Discipline
        fields = [
            "id", "code", "name_fa", "name_en", "original_name", "aliases",
            "description", "classification_system", "external_classification_code",
            "parent", "parent_code", "parent_name_fa", "is_active",
        ]
