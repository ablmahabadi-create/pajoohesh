from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    AlertRuleViewSet,
    CalendarEventViewSet,
    CalendarExportView,
    ComparisonStateViewSet,
    DataDeletionRequestView,
    ExportDataView,
    FolderItemViewSet,
    FolderViewSet,
    ImportDataView,
    LegacyImportView,
    NotificationViewSet,
    PersonalNoteViewSet,
    PlannerTaskViewSet,
    RecommendationFeedbackViewSet,
    ReminderViewSet,
    SavedConferenceViewSet,
    SavedOpportunityViewSet,
    SavedSearchViewSet,
    SearchHistoryViewSet,
    WatchlistViewSet,
)

router = DefaultRouter()
router.register("me/saved-opportunities", SavedOpportunityViewSet, basename="saved-opportunity")
router.register("me/saved-conferences", SavedConferenceViewSet, basename="saved-conference")
router.register("me/folders", FolderViewSet, basename="folder")
router.register("me/folder-items", FolderItemViewSet, basename="folder-item")
router.register("me/notes", PersonalNoteViewSet, basename="note")
router.register("me/tasks", PlannerTaskViewSet, basename="task")
router.register("me/reminders", ReminderViewSet, basename="reminder")
router.register("me/saved-searches", SavedSearchViewSet, basename="saved-search")
router.register("me/alert-rules", AlertRuleViewSet, basename="alert-rule")
router.register("me/watchlists", WatchlistViewSet, basename="watchlist")
router.register("me/comparisons", ComparisonStateViewSet, basename="comparison")
router.register("me/recommendation-feedback", RecommendationFeedbackViewSet, basename="recommendation-feedback")
router.register("me/notifications", NotificationViewSet, basename="notification")
router.register("me/history", SearchHistoryViewSet, basename="search-history")
router.register("me/calendar", CalendarEventViewSet, basename="calendar-event")

urlpatterns = [
    path("me/calendar/export/", CalendarExportView.as_view(), name="calendar-export"),
    path("me/export/", ExportDataView.as_view(), name="data-export"),
    path("me/import/", ImportDataView.as_view(), name="data-import"),
    path("me/import/legacy/", LegacyImportView.as_view(), name="legacy-import"),
    path("me/data-deletion/", DataDeletionRequestView.as_view(), name="data-deletion"),
] + router.urls
