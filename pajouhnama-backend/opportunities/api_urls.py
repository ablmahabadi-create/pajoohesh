from django.urls import path
from rest_framework.routers import DefaultRouter

from .editorial import EditorialOpportunityViewSet
from .management_views import (
    ManagementImportBatchListView,
    ManagementImportRollbackView,
    ManagementImportView,
)
from .views import EligibilityCheckView, OpportunityFacetsView, OpportunityViewSet

router = DefaultRouter()
router.register("opportunities", OpportunityViewSet, basename="opportunity")
router.register("editorial/opportunities", EditorialOpportunityViewSet, basename="editorial-opportunity")

urlpatterns = router.urls + [
    path("opportunities-facets/", OpportunityFacetsView.as_view(), name="opportunity-facets"),
    path("eligibility/check/", EligibilityCheckView.as_view(), name="eligibility-check"),
    path("editorial/import/opportunities/", ManagementImportView.as_view(), name="editorial-import-opportunities"),
    path("editorial/import/batches/", ManagementImportBatchListView.as_view(), name="editorial-import-batches"),
    path(
        "editorial/import/batches/<uuid:batch_id>/rollback/",
        ManagementImportRollbackView.as_view(),
        name="editorial-import-rollback",
    ),
    # Language-specific paths
    path("search/", SearchView.as_view(), name="search"),
    path("search/suggestions/", SearchSuggestionsView.as_view(), name="search-suggestions"),
    path("search/facets/", SearchFacetsView.as_view(), name="search-facets"),
    path("advanced/", AdvancedOpportunityListView.as_view(), name="advanced-opportunities"),
    path("<slug:slug>/", OpportunityDetailView.as_view(), name="opportunity-detail"),
]