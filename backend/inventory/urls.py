from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import InventoryMovementViewSet, LowStockViewSet, StockAlertViewSet, adjust_inventory

router = DefaultRouter()
router.register("low-stock", LowStockViewSet, basename="low-stock")
router.register("movements", InventoryMovementViewSet, basename="inventory-movements")
router.register("stock-alerts", StockAlertViewSet, basename="stock-alerts")

urlpatterns = [
    path("adjust/", adjust_inventory, name="inventory-adjust"),
    path("", include(router.urls)),
]
