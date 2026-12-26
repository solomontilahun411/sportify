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
