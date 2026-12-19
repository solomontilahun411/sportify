from django.urls import path
from .views import create_payment_session
from .webhooks import stripe_webhook

urlpatterns = [
    path("create-intent/", create_payment_session, name="payment-create-intent"),
    path("webhook/stripe/", stripe_webhook, name="payment-stripe-webhook"),
]
