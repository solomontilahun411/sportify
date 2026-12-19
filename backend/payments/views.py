from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from orders.models import Order
from .gateways import create_stripe_payment_intent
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
            "status": "pending",
        },
    )
    return Response({"client_secret": intent["client_secret"]})
