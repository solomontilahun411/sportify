from rest_framework.routers import DefaultRouter
from .views import LowStockViewSet

router = DefaultRouter()
router.register("low-stock", LowStockViewSet, basename="low-stock")
urlpatterns = router.urls
