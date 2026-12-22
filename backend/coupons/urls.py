from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import CouponViewSet, validate_coupon

router = DefaultRouter()
router.register("", CouponViewSet, basename="coupons")

urlpatterns = [
    path("validate/", validate_coupon, name="coupon-validate"),
    path("", include(router.urls)),
]
