from django.contrib.auth import get_user_model
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from audit.models import AuditLog
from common.permissions import IsAdminRole
from conferences.models import Conference
from opportunities.models import Opportunity
from organizations.models import Organization
from research_needs.models import ResearchNeed


def get_analytics_counts():
    User = get_user_model()
    return {
        "users": User.objects.count(),
        "active_users": User.objects.filter(is_active=True).count(),
    }


@api_view(["GET"])
@permission_classes([IsAdminRole])
def admin_dashboard_analytics(request):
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
    return Response({
        "counts": counts,
        "users": {"total": counts["users"], "active": counts["active_users"]},
        "content": {key: counts[key] for key in ("opportunities", "conferences", "research_needs", "organizations")},
        "audit": {"total": counts["audit_logs"]},
    })
