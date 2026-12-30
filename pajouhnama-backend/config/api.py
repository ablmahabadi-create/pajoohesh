from django.urls import include, path
from .analytics_views import admin_dashboard_analytics

urlpatterns = [
    path("admin/dashboard/analytics/", admin_dashboard_analytics, name="admin-dashboard-analytics"),
    path("", include("opportunities.api_urls")),
    path("", include("conferences.api_urls")),
    path("", include("research_needs.api_urls")),
    path("", include("programs.api_urls")),
    path("", include("organizations.api_urls")),
    path("", include("geography.api_urls")),
    path("", include("disciplines.api_urls")),
    path("", include("sources.api_urls")),
    path("", include("search.api_urls")),
    path("", include("accounts.api_urls")),
    path("", include("workspace.api_urls")),
    path("", include("submissions.api_urls")),
    path("", include("audit.api_urls")),
]