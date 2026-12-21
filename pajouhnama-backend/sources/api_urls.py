from rest_framework.routers import DefaultRouter

from .views import EditorialSourceViewSet, SourceViewSet

router = DefaultRouter()
router.register("sources", SourceViewSet, basename="source")
router.register("editorial/sources", EditorialSourceViewSet, basename="editorial-source")

urlpatterns = router.urls
