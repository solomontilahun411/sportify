import os
import re
import secrets
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from config.notifications import send_order_confirmation_notification
from orders.models import Order
from .gateways import (
    create_stripe_payment_intent,
    initialize_chapa_payment,
    verify_chapa_transaction,
)
from .models import Payment

MANUAL_REF_RE = re.compile(r"^[A-Za-z0-9_-]{6,40}$")


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def create_payment_session(request):
    order_number = request.data.get("order_number")
    order = Order.objects.filter(order_number=order_number, user=request.user).first()
    if not order:
        return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)
    try:
        intent = create_stripe_payment_intent(order=order)
    except RuntimeError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    Payment.objects.update_or_create(
        order=order,
        defaults={
            "provider": "stripe",
            "provider_reference": intent["id"],
            "amount": order.total,
            "currency": "USD",
            "status": "pending",
        },
    )
    return Response({"client_secret": intent["client_secret"]})


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def initialize_chapa_session(request):
    order_number = request.data.get("order_number")
    return_url = str(request.data.get("return_url", "")).strip()
    order = Order.objects.filter(order_number=order_number, user=request.user).first()
    if not order:
        return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

    tx_ref = f"SPT-{order.order_number}-{secrets.token_hex(4).upper()}"
    try:
        session = initialize_chapa_payment(
            order=order,
            tx_ref=tx_ref,
            return_url=return_url,
        )
    except RuntimeError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    Payment.objects.update_or_create(
        order=order,
        defaults={
            "provider": "chapa",
            "provider_reference": tx_ref,
            "amount": session["amount_etb"],
            "currency": "ETB",
            "status": "pending",
        },
    )
    return Response(session, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def submit_manual_payment_reference(request):
    order_number = str(request.data.get("order_number", "")).strip()
    provider = str(request.data.get("provider", "")).strip().lower()
    reference = str(request.data.get("reference", "")).strip().upper()

    if provider not in ("telebirr", "cbe_birr"):
        return Response(
            {"detail": "Supported providers are telebirr and cbe_birr."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not MANUAL_REF_RE.match(reference):
        return Response(
            {"detail": "Payment reference must be 6-40 alphanumeric characters."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    order = Order.objects.filter(order_number=order_number, user=request.user).first()
    if not order:
        return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

    payment, _ = Payment.objects.update_or_create(
        order=order,
        defaults={
            "provider": provider,
            "provider_reference": reference,
            "amount": order.total,
            "currency": "ETB",
            "status": "pending",
        },
    )
    order.payment_method = provider
    order.payment_reference = reference
    order.payment_status = "Awaiting Provider Verification"
    order.save(update_fields=["payment_method", "payment_reference", "payment_status"])
    return Response(
        {
            "order_number": order.order_number,
            "provider": payment.provider,
            "reference": payment.provider_reference,
            "payment_status": payment.status,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def initialize_paypal_session(request):
    order_number = str(request.data.get("order_number", "")).strip()
    order = Order.objects.filter(order_number=order_number, user=request.user).first()
    if not order:
        return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

    client_id = os.getenv("PAYPAL_CLIENT_ID", "").strip()
    client_secret = os.getenv("PAYPAL_CLIENT_SECRET", "").strip()
    if not client_id or not client_secret:
        return Response(
            {"detail": "PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are not configured on the backend."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    Payment.objects.update_or_create(
        order=order,
        defaults={
            "provider": "paypal",
            "provider_reference": f"PP-{order.order_number}",
            "amount": order.total,
            "currency": "USD",
            "status": "pending",
        },
    )
    return Response(
        {
            "order_number": order.order_number,
            "payment_status": "pending",
            "detail": "PayPal credentials detected — order queued for verified PayPal capture.",
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def verify_chapa_payment(request, tx_ref: str):
    payment = Payment.objects.select_related("order").filter(
        provider="chapa",
        provider_reference=tx_ref,
    ).first()
    if not payment:
        return Response({"detail": "Payment reference not found."}, status=status.HTTP_404_NOT_FOUND)

    is_admin = bool(request.user.is_staff or getattr(request.user, "role", "") == "admin")
    if not is_admin and payment.order.user_id != request.user.id:
        return Response({"detail": "Not permitted to verify this payment."}, status=status.HTTP_403_FORBIDDEN)

    try:
        result = verify_chapa_transaction(tx_ref=tx_ref)
    except RuntimeError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    if result["verified"] and payment.status != "succeeded":
        payment.status = "succeeded"
        payment.save(update_fields=["status", "updated_at"])
        payment.order.status = "processing"
        payment.order.save(update_fields=["status"])
        send_order_confirmation_notification(payment.order)

    return Response(
        {
            "order_number": payment.order.order_number,
            "payment_status": payment.status,
            "verified": result["verified"],
            "currency": result["currency"],
        }
    )
