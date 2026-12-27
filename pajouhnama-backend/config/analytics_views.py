from django.contrib.auth import get_user_model
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView
from common.permissions import IsAdminRole
from opportunities.models import Opportunity
from conferences.models import Conference
from research_needs.models import ResearchNeed
from organizations.models import Organization
from audit.models import AuditLog


class AnalyticsCountsSerializer(serializers.Serializer):
    users = serializers.IntegerField()
    active_users = serializers.IntegerField()
    opportunities = serializers.IntegerField()
    conferences = serializers.IntegerField()
    research_needs = serializers.IntegerField()
    organizations = serializers.IntegerField()
    audit_logs = serializers.IntegerField()


class AdminDashboardAnalyticsSerializer(serializers.Serializer):
    counts = AnalyticsCountsSerializer()
    users = serializers.DictField(child=serializers.IntegerField())
    content = serializers.DictField(child=serializers.IntegerField())
    audit = serializers.DictField(child=serializers.IntegerField())


class AdminDashboardAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    @extend_schema(responses=AdminDashboardAnalyticsSerializer, tags=["admin"])
    def get(self, request):
        User = get_user_model()
        counts = {
            "users": User.objects.count(),
            "active_users": User.objects.filter(is_active=True).count(),
            "opportunities": Opportunity.objects.count(),
            "conferences": Conference.objects.count(),
            "research_needs": ResearchNeed.objects.count(),
            "organizations": Organization.objects.count(),
            "audit_logs": AuditLog.objects.count(),
        }
        return Response({"counts": counts, "users": {"total": counts["users"], "active": counts["active_users"]},
                         "content": {key: counts[key] for key in ("opportunities", "conferences", "research_needs", "organizations")},
                         "audit": {"total": counts["audit_logs"]}})
