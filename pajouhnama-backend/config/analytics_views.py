from django.contrib.auth import get_user_model


def get_analytics_counts():
    User = get_user_model()
    return {
        "users": User.objects.count(),
        "active_users": User.objects.filter(is_active=True).count(),
    }


def admin_dashboard_analytics():
    User = get_user_model()
    counts = {
        "users": User.objects.count(),
        "active_users": User.objects.filter(is_active=True).count(),
        "opportunities": 0,  # Placeholder - would need Opportunity model
        "conferences": 0,  # Placeholder - would need Conference model
        "research_needs": 0,  # Placeholder - would need ResearchNeed model
        "organizations": 0,  # Placeholder - would need Organization model
        "audit_logs": 0,  # Placeholder - would need AuditLog model
    }
    return {
        "counts": counts,
        "users": {"total": counts["users"], "active": counts["active_users"]},
        "content": {key: counts[key] for key in ("opportunities", "conferences", "research_needs", "organizations")},
        "audit": {"total": counts["audit_logs"]},
    }