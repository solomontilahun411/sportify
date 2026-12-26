from decimal import Decimal
import uuid
from django.db import transaction
from carts.models import Cart
from .models import Order, OrderItem


@transaction.atomic
def create_order_from_cart(*, user, shipping_address: dict, delivery_method: str = "standard", coupon_code: str = "") -> Order:
    """Builds an Order atomically from the authenticated user's cart."""
    cart = Cart.objects.select_related("user").get(user=user)
    items = list(cart.items.select_related("variant__product"))
    if not items:
        raise ValueError("Cart is empty.")

    subtotal = sum((item.variant.product.price * item.quantity for item in items), Decimal("0.00"))
    shipping_cost = Decimal("0.00") if (delivery_method == "standard" and subtotal >= Decimal("100.00")) else Decimal("15.00" if delivery_method == "express" else "25.00" if delivery_method == "next-day" else "12.00")
    total = subtotal + shipping_cost

    order = Order.objects.create(
        order_number=f"SP-{uuid.uuid4().hex[:8].upper()}",
        user=user,
        customer_email=user.email,
        customer_name=f"{user.first_name} {user.last_name}".strip() or user.username,
        shipping_address=shipping_address,
        delivery_method=delivery_method,
        coupon_code=coupon_code,
        subtotal=subtotal,
        shipping_cost=shipping_cost,
        total=total,
    )

    for item in items:
        OrderItem.objects.create(
            order=order,
            variant=item.variant,
            product_name=item.variant.product.name,
            unit_price=item.variant.product.price,
            quantity=item.quantity,
        )

    cart.items.all().delete()
    from config.notifications import send_order_confirmation_notification

    send_order_confirmation_notification(order)
    return order
