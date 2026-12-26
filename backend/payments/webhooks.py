import hashlib
import hmac
import json
from django.conf import settings
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
import stripe
from config.notifications import send_order_confirmation_notification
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
            order = Order.objects.filter(order_number=order_number).first()
            if order:
                send_order_confirmation_notification(order)

    return HttpResponse(status=200)


@csrf_exempt
def chapa_webhook(request):
    """Verifies Chapa HMAC-SHA256 webhook signatures before confirming payment."""
    secret = getattr(settings, "CHAPA_WEBHOOK_SECRET", "").strip()
    if not secret:
        return HttpResponse("Chapa webhook secret not configured", status=503)

    payload = request.body
    sig_header = (
        request.META.get("HTTP_X_CHAPA_SIGNATURE")
        or request.META.get("HTTP_CHAPA_SIGNATURE")
        or ""
    ).strip()
    if not sig_header:
        return HttpResponse("Missing signature", status=400)

    expected = hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig_header):
        return HttpResponse("Invalid signature", status=400)

    try:
        event = json.loads(payload.decode("utf-8"))
    except ValueError:
        return HttpResponse("Invalid JSON", status=400)

    tx_ref = str(event.get("tx_ref") or "").strip()
    ev_status = str(event.get("status") or "").lower()
    if tx_ref and ev_status == "success":
        payment = Payment.objects.select_related("order").filter(
            provider="chapa",
            provider_reference=tx_ref,
        ).first()
        if payment and payment.status != "succeeded":
            payment.status = "succeeded"
            payment.save(update_fields=["status", "updated_at"])
            payment.order.status = "processing"
            payment.order.save(update_fields=["status"])
            send_order_confirmation_notification(payment.order)

    return HttpResponse(status=200)
