from django.urls import path

from .views import SearchFacetsView, SearchSuggestionsView, SearchView

urlpatterns = [
    path("search/", SearchView.as_view(), name="search"),
    path("search/suggestions/", SearchSuggestionsView.as_view(), name="search-suggestions"),
    path("search/facets/", SearchFacetsView.as_view(), name="search-facets"),
]
