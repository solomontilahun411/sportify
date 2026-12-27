from decimal import Decimal
import uuid
from django.db import transaction
from carts.models import Cart
from products.models import ProductVariant
from .models import Order, OrderItem

ETHIOPIA_ZONE_FEES = {
    "store_pickup_bole": (Decimal("0.00"), None),
    "addis_central": (Decimal("3.00"), Decimal("100.00")),
    "addis_outer": (Decimal("4.00"), Decimal("100.00")),
    "regional_adama": (Decimal("6.00"), None),
    "regional_major": (Decimal("9.00"), None),
    "international": (Decimal("15.00"), None),
}

ALLOWED_PAYMENT_METHODS = {
    "cod",
    "chapa",
    "telebirr",
    "cbe_birr",
    "chapa_telebirr",
    "stripe_sandbox",
    "paypal",
}


def compute_shipping_cost(*, delivery_method: str, delivery_zone: str, subtotal: Decimal) -> Decimal:
    zone = (delivery_zone or "").strip()
    if zone in ETHIOPIA_ZONE_FEES:
        fee, free_over = ETHIOPIA_ZONE_FEES[zone]
        if free_over is not None and subtotal >= free_over:
            return Decimal("0.00")
        return fee
    if delivery_method == "standard" and subtotal >= Decimal("100.00"):
        return Decimal("0.00")
    if delivery_method == "express":
        return Decimal("15.00")
    if delivery_method == "next-day":
        return Decimal("25.00")
    return Decimal("12.00")


def restore_order_stock_locked(order: Order) -> bool:
    """Restores variant stock once per cancelled order. Caller must hold a DB lock."""
    if order.stock_restored:
        return False
    for item in order.items.select_related("variant"):
        variant = ProductVariant.objects.select_for_update().filter(pk=item.variant_id).first()
        if variant:
            variant.stock += item.quantity
            variant.save(update_fields=["stock"])
    order.stock_restored = True
    order.save(update_fields=["stock_restored"])
    return True


@transaction.atomic
def create_order_from_cart(
    *,
    user,
    shipping_address: dict,
    delivery_method: str = "standard",
    delivery_zone: str = "",
    pickup_location: str = "",
    payment_method: str = "",
    payment_reference: str = "",
    coupon_code: str = "",
) -> Order:
    """Builds an Order atomically from the authenticated user's cart."""
    cart = Cart.objects.select_related("user").get(user=user)
    items = list(cart.items.select_related("variant__product"))
    if not items:
        raise ValueError("Cart is empty.")

    subtotal = sum((item.variant.product.price * item.quantity for item in items), Decimal("0.00"))
    clean_zone = str(delivery_zone or "").strip()[:40]
    if clean_zone and clean_zone not in ETHIOPIA_ZONE_FEES:
        clean_zone = ""
    shipping_cost = compute_shipping_cost(
        delivery_method=delivery_method,
        delivery_zone=clean_zone,
        subtotal=subtotal,
    )
    total = subtotal + shipping_cost

    clean_payment_method = str(payment_method or "").strip().lower()
    if clean_payment_method not in ALLOWED_PAYMENT_METHODS:
        clean_payment_method = ""
    initial_payment_status = (
        "Cash on Delivery Pending"
        if clean_payment_method == "cod"
        else "Awaiting Provider Verification"
    )
    initial_status = "processing" if clean_payment_method == "cod" else "pending_payment"

    order = Order.objects.create(
        order_number=f"SP-{uuid.uuid4().hex[:8].upper()}",
        user=user,
        customer_email=user.email,
        customer_name=f"{user.first_name} {user.last_name}".strip() or user.username,
        shipping_address=shipping_address,
        delivery_method=delivery_method,
        delivery_zone=clean_zone,
        pickup_location=str(pickup_location or "").strip()[:200]
        if clean_zone == "store_pickup_bole"
        else "",
        payment_method=clean_payment_method,
        payment_reference=str(payment_reference or "").strip().upper()[:80],
        payment_status=initial_payment_status,
        status=initial_status,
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


@transaction.atomic
def cancel_order_with_restock(*, order_id: int) -> Order:
    """Cancels an eligible order and atomically restores variant stock once."""
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.status not in ("pending_payment", "processing"):
        raise ValueError("Only pending or processing orders can be cancelled.")
    order.status = "cancelled"
    order.save(update_fields=["status"])
    restore_order_stock_locked(order)
    from config.notifications import send_order_cancelled_notification

    send_order_cancelled_notification(order)
    return order
