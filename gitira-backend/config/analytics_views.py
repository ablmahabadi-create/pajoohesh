from datetime import datetime, timedelta, timezone as dt_timezone

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db.models import Count, Q
from django.db.models.functions import TruncDay
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.models import RoleAssignment
from audit.models import AuditLog
from common.choices import PublicationStatus
from common.permissions import IsAdminRole
from conferences.models import Conference
from opportunities.models import Opportunity
from organizations.models import Organization
from research_needs.models import ResearchNeed


def _role_distribution(now):
    active = RoleAssignment.objects.filter(
        revoked_at__isnull=True,
        starts_at__lte=now,
    ).filter(Q(ends_at__isnull=True) | Q(ends_at__gt=now))
    rows = (
        active.values("role__name")
        .annotate(count=Count("id"))
        .order_by("-count", "role__name")
    )
    distribution = [{"name": row["role__name"], "count": row["count"]} for row in rows]
    return {"total_assignments": active.count(), "distribution": distribution}


def _signups(now):
    today = now.date()
    current_start = timezone.make_aware(
        datetime.combine(today - timedelta(days=29), datetime.min.time()),
        dt_timezone.utc,
    )
    current_end = current_start + timedelta(days=30)
    previous_start = current_start - timedelta(days=30)

    def counts(start, end):
        rows = (
            get_user_model()
            .objects.filter(date_joined__gte=start, date_joined__lt=end)
            .annotate(day=TruncDay("date_joined"))
            .values("day")
            .annotate(count=Count("id"))
        )
        return {row["day"].date(): row["count"] for row in rows}

    current_counts = counts(current_start, current_end)
    previous_counts = counts(previous_start, current_start)
    series = []
    for index in range(30):
        day = current_start.date() + timedelta(days=index)
        series.append({"date": day.isoformat(), "count": current_counts.get(day, 0)})
    current_total = sum(item["count"] for item in series)
    previous_total = sum(previous_counts.values())
    change = None
    if previous_total:
        change = round((current_total - previous_total) / previous_total * 100, 1)
    elif current_total:
        change = None
    return {
        "series": series,
        "current": current_total,
        "previous": previous_total,
        "change_percent": change,
        "timezone": "UTC",
        "current_days": 30,
        "previous_days": 30,
    }


def _needs_review(now):
    open_statuses = [PublicationStatus.DRAFT, PublicationStatus.PENDING_REVIEW]
    queryset = Opportunity.objects.filter(publication_status__in=open_statuses)
    count = queryset.count()
    items = []
    for row in queryset.order_by("-updated_at")[:100]:
        title = row.original_title or row.localized_titles.get("fa") or row.slug
        items.append(
            {
                "id": str(row.pk),
                "tracking_id": row.internal_id,
                "title": title,
                "status": row.publication_status,
                "kind": "opportunity",
                "updated_at": row.updated_at.isoformat(),
            }
        )
    items.sort(key=lambda item: item["updated_at"], reverse=True)
    return {"count": count, "items": items[:5], "as_of": now.isoformat()}


@api_view(["GET"])
@permission_classes([IsAdminRole])
def admin_dashboard_analytics(request):
    User = get_user_model()
    now = timezone.now()
    counts = {
        "users": User.objects.count(),
        "active_users": User.objects.filter(is_active=True).count(),
        "opportunities": Opportunity.objects.count(),
        "conferences": Conference.objects.count(),
        "research_needs": ResearchNeed.objects.count(),
        "organizations": Organization.objects.count(),
        "audit_logs": AuditLog.objects.count(),
    }
    role = _role_distribution(now)
    signups = _signups(now)
    review = _needs_review(now)
    return Response(
        {
            "counts": counts,
            "users": {"total": counts["users"], "active": counts["active_users"]},
            "content": {key: counts[key] for key in ("opportunities", "conferences", "research_needs", "organizations")},
            "audit": {"total": counts["audit_logs"]},
            "roles": {
                "groups": Group.objects.count(),
                "total_assignments": role["total_assignments"],
                "distribution": role["distribution"],
            },
            "signups": signups,
            "needs_review": review,
            "metadata": {
                "generated_at": now.isoformat(),
                "roles_basis": "active_role_assignments",
                "signups_basis": "user_date_joined_utc_date",
                "needs_review_basis": "open_opportunities",
            },
        }
    )
