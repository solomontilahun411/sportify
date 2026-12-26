from django.urls import path
from .views import (
    create_payment_session,
    initialize_chapa_session,
    initialize_paypal_session,
    submit_manual_payment_reference,
    verify_chapa_payment,
)
from .webhooks import chapa_webhook, stripe_webhook

urlpatterns = [
    path("create-intent/", create_payment_session, name="payment-create-intent"),
    path("chapa/initialize/", initialize_chapa_session, name="payment-chapa-initialize"),
    path("chapa/verify/<str:tx_ref>/", verify_chapa_payment, name="payment-chapa-verify"),
    path("manual-reference/", submit_manual_payment_reference, name="payment-manual-reference"),
    path("paypal/initialize/", initialize_paypal_session, name="payment-paypal-initialize"),
    path("webhook/stripe/", stripe_webhook, name="payment-stripe-webhook"),
    path("webhook/chapa/", chapa_webhook, name="payment-chapa-webhook"),
]
