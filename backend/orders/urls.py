from rest_framework.routers import DefaultRouter
from .views import GiftCardViewSet, OrderViewSet, ReturnRequestViewSet

router = DefaultRouter()
router.register("returns", ReturnRequestViewSet, basename="order-returns")
router.register("gift-cards", GiftCardViewSet, basename="gift-cards")
router.register("", OrderViewSet, basename="orders")
urlpatterns = router.urls
