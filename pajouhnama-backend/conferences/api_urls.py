from django.urls import path
from rest_framework.routers import DefaultRouter

from .editorial import EditorialConferenceIndexingViewSet, EditorialConferenceViewSet
from .views import ConferenceCalendarView, ConferenceFacetsView, ConferenceViewSet

router = DefaultRouter()
router.register("conferences", ConferenceViewSet, basename="conference")
router.register("editorial/conferences", EditorialConferenceViewSet, basename="editorial-conference")
router.register("editorial/conference-indexings", EditorialConferenceIndexingViewSet, basename="editorial-conference-indexing")

urlpatterns = [
    path("conferences/facets/", ConferenceFacetsView.as_view(), name="conference-facets"),
    path("conferences/calendar/", ConferenceCalendarView.as_view(), name="conference-calendar"),
] + router.urls
