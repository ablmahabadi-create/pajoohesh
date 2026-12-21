from rest_framework.routers import DefaultRouter

from .views import ResearchNeedViewSet

router = DefaultRouter()
router.register("needs", ResearchNeedViewSet, basename="research-need")

urlpatterns = router.urls
