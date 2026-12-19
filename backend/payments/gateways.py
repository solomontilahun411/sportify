from django.conf import settings
import stripe


def create_stripe_payment_intent(*, order) -> dict:
    """Creates a server-side Stripe PaymentIntent when STRIPE_SECRET_KEY is configured."""
    if not settings.STRIPE_SECRET_KEY:
        raise RuntimeError("STRIPE_SECRET_KEY is not configured.")
    stripe.api_key = settings.STRIPE_SECRET_KEY
    intent = stripe.PaymentIntent.create(
        amount=int(order.total * 100),
        currency="usd",
        metadata={"order_number": order.order_number},
        automatic_payment_methods={"enabled": True},
    )
    return {"id": intent.id, "client_secret": intent.client_secret}
