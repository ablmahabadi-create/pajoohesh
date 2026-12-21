from rest_framework.routers import DefaultRouter

from .views import FundedProjectViewSet, ResearchProgramViewSet

router = DefaultRouter()
router.register("programs", ResearchProgramViewSet, basename="program")
router.register("funded-projects", FundedProjectViewSet, basename="funded-project")

urlpatterns = router.urls
