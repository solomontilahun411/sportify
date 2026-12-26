import json
import urllib.error
import urllib.request
from urllib.parse import quote, urlparse
from django.conf import settings
import stripe

CHAPA_INIT_URL = "https://api.chapa.co/v1/transaction/initialize"
CHAPA_VERIFY_BASE_URL = "https://api.chapa.co/v1/transaction/verify/"


def _is_allowed_return_url(candidate: str) -> bool:
    if not candidate:
        return False
    parsed = urlparse(candidate)
    if parsed.scheme not in ("https", "http") or not parsed.netloc:
        return False
    origin = f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
    allowed = set(getattr(settings, "CORS_ALLOWED_ORIGINS", []))
    return origin in allowed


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


def initialize_chapa_payment(*, order, tx_ref: str, return_url: str = "", callback_url: str = "") -> dict:
    """Initializes a Chapa hosted checkout session (supports Telebirr, CBE Birr, Amole, cards)."""
    secret_key = getattr(settings, "CHAPA_SECRET_KEY", "").strip()
    if not secret_key:
        raise RuntimeError("CHAPA_SECRET_KEY is not configured.")

    rate = float(getattr(settings, "CHAPA_USD_TO_ETB_RATE", 128.0) or 128.0)
    amount_etb = round(float(order.total) * rate, 2)
    name_parts = (order.customer_name or "Customer").strip().split(None, 1)
    first_name = name_parts[0]
    last_name = name_parts[1] if len(name_parts) > 1 else "SPORTIFY"

    payload = {
        "amount": f"{amount_etb:.2f}",
        "currency": "ETB",
        "email": order.customer_email,
        "first_name": first_name[:60],
        "last_name": last_name[:60],
        "tx_ref": tx_ref,
        "customization": {
            "title": "SPORTIFY Order",
            "description": f"Payment for order {order.order_number}",
        },
    }
    if _is_allowed_return_url(return_url):
        payload["return_url"] = return_url
    if _is_allowed_return_url(callback_url):
        payload["callback_url"] = callback_url

    req = urllib.request.Request(
        CHAPA_INIT_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {secret_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise RuntimeError(f"Chapa initialization failed: {type(exc).__name__}") from exc

    checkout_url = (body.get("data") or {}).get("checkout_url")
    if body.get("status") != "success" or not checkout_url:
        raise RuntimeError("Chapa did not return a checkout URL.")

    return {
        "tx_ref": tx_ref,
        "amount_etb": amount_etb,
        "currency": "ETB",
        "checkout_url": checkout_url,
    }


def verify_chapa_transaction(*, tx_ref: str) -> dict:
    """Verifies a Chapa transaction status server-side."""
    secret_key = getattr(settings, "CHAPA_SECRET_KEY", "").strip()
    if not secret_key:
        raise RuntimeError("CHAPA_SECRET_KEY is not configured.")

    safe_ref = quote(tx_ref, safe="-_")
    req = urllib.request.Request(
        f"{CHAPA_VERIFY_BASE_URL}{safe_ref}",
        headers={"Authorization": f"Bearer {secret_key}"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise RuntimeError(f"Chapa verification failed: {type(exc).__name__}") from exc

    data = body.get("data") or {}
    return {
        "verified": body.get("status") == "success" and data.get("status") == "success",
        "status": data.get("status", "unknown"),
        "amount": data.get("amount"),
        "currency": data.get("currency", "ETB"),
        "reference": data.get("reference", ""),
    }
