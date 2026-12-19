from django.conf import settings
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
import stripe
from orders.models import Order
from .models import Payment


@csrf_exempt
def stripe_webhook(request):
    """Verifies Stripe webhook signatures before marking any order as paid."""
    if not settings.STRIPE_WEBHOOK_SECRET:
        return HttpResponse("Webhook secret not configured", status=503)

    payload = request.body
    sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
    try:
        event = stripe.Webhook.construct_event(payload, sig_header, settings.STRIPE_WEBHOOK_SECRET)
    except Exception:
        return HttpResponse(status=400)

    if event["type"] == "payment_intent.succeeded":
        intent = event["data"]["object"]
        order_number = intent.get("metadata", {}).get("order_number")
        if order_number:
            Order.objects.filter(order_number=order_number).update(status="processing")
            Payment.objects.filter(provider_reference=intent["id"]).update(status="succeeded")

    return HttpResponse(status=200)
