from django.urls import path
from .views import (
    create_payment_session,
    initialize_chapa_session,
    verify_chapa_payment,
)
from .webhooks import chapa_webhook, stripe_webhook

urlpatterns = [
    path("create-intent/", create_payment_session, name="payment-create-intent"),
    path("chapa/initialize/", initialize_chapa_session, name="payment-chapa-initialize"),
    path("chapa/verify/<str:tx_ref>/", verify_chapa_payment, name="payment-chapa-verify"),
    path("webhook/stripe/", stripe_webhook, name="payment-stripe-webhook"),
    path("webhook/chapa/", chapa_webhook, name="payment-chapa-webhook"),
]
