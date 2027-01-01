from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    ContactMessageViewSet,
    CorrectionRequestViewSet,
    CorrectionTrackingView,
    EditorialCorrectionViewSet,
    EditorialSubmissionViewSet,
    EditorialRecordSuggestionViewSet,
    OpportunitySuggestionViewSet,
    RecordSuggestionTrackingView,
    RecordSuggestionViewSet,
    SuggestionTrackingView,
)

router = DefaultRouter()
router.register("submissions/opportunity-suggestions", OpportunitySuggestionViewSet, basename="suggestion")
router.register("corrections", CorrectionRequestViewSet, basename="correction")
router.register("contact", ContactMessageViewSet, basename="contact")
router.register("editorial/submissions", EditorialSubmissionViewSet, basename="editorial-submission")
router.register("editorial/corrections", EditorialCorrectionViewSet, basename="editorial-correction")
router.register("submissions/record-suggestions", RecordSuggestionViewSet, basename="record-suggestion")
router.register(
    "editorial/record-suggestions", EditorialRecordSuggestionViewSet, basename="editorial-record-suggestion"
)

urlpatterns = router.urls + [
    path("submissions/<str:tracking_id>/", SuggestionTrackingView.as_view(), name="suggestion-tracking"),
    path(
        "submissions/record-suggestions/<str:tracking_id>/",
        RecordSuggestionTrackingView.as_view(),
        name="record-suggestion-tracking",
    ),
    path("corrections/<str:tracking_id>/", CorrectionTrackingView.as_view(), name="correction-tracking"),
]
