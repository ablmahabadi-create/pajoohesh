from django.urls import include, path

from common.views import health

urlpatterns = [
    path("health/", health, name="health"),
    path("api/v1/", include("accounts.api_urls")),
]
