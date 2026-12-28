from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    AddressViewSet,
    MeView,
    NewsletterSubscriberViewSet,
    RegisterView,
    SupportMessageViewSet,
    password_reset_confirm,
    password_reset_request,
    redeem_club_points,
    store_settings_view,
)

router = DefaultRouter()
router.register("addresses", AddressViewSet, basename="addresses")
router.register("support", SupportMessageViewSet, basename="support-messages")
router.register("newsletter", NewsletterSubscriberViewSet, basename="newsletter-subscribers")

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", TokenObtainPairView.as_view(), name="auth-login"),
    path("refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("password-reset/", password_reset_request, name="auth-password-reset"),
    path("password-reset/confirm/", password_reset_confirm, name="auth-password-reset-confirm"),
    path("redeem-points/", redeem_club_points, name="auth-redeem-points"),
    path("settings/", store_settings_view, name="store-settings"),
    path("", include(router.urls)),
]
