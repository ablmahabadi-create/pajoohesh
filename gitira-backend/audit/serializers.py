from rest_framework import serializers

from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source="actor.username", read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            "id", "actor", "actor_username", "action", "target_type", "target_id", "method",
            "path", "status_code", "request_id", "ip_address", "metadata", "created_at",
        ]
