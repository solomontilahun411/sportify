"""
Server-side Email & SMS notification helpers for SPORTIFY.
Reads all provider settings from environment variables. Failures are logged
without blocking order, return, gift-card, or restock transactions.
"""
import json
import logging
import urllib.error
import urllib.request
from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)

AFROMESSAGE_SEND_URL = "https://api.afromessage.com/api/send"


def _send_email_safe(subject: str, message: str, recipient: str) -> bool:
    clean = (recipient or "").strip()
    if not clean or "@" not in clean:
        return False
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=getattr(settings, "DEFAULT_FROM_EMAIL", "no-reply@sportify.store"),
            recipient_list=[clean],
            fail_silently=False,
        )
        return True
    except Exception as exc:
        logger.warning("Email notification failed for %s: %s", clean, type(exc).__name__)
        return False


def _send_sms_safe(phone: str, message: str) -> bool:
    api_key = getattr(settings, "AFROMESSAGE_API_KEY", "").strip()
    clean_phone = (phone or "").strip()
    if not api_key or not clean_phone:
        return False

    payload = {
        "to": clean_phone,
        "message": message[:480],
    }
    sender_id = getattr(settings, "AFROMESSAGE_SENDER_ID", "").strip()
    if sender_id:
        payload["sender"] = sender_id

    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        AFROMESSAGE_SEND_URL,
        data=data,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return 200 <= resp.status < 300
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        logger.warning("SMS notification failed: %s", type(exc).__name__)
        return False


def _order_phone(order) -> str:
    addr = order.shipping_address if isinstance(order.shipping_address, dict) else {}
    return str(addr.get("phone") or "").strip()


def send_order_confirmation_notification(order) -> dict:
    subject = f"SPORTIFY Order Confirmed — {order.order_number}"
    body = (
        f"Hi {order.customer_name},\n\n"
        f"Thank you for shopping with SPORTIFY! Your order {order.order_number} "
        f"has been received.\n"
        f"Status: {order.get_status_display()}\n"
        f"Total: ${order.total:.2f}\n\n"
        "You can track your order anytime in the Orders section of SPORTIFY."
    )
    sms_text = (
        f"SPORTIFY: Order {order.order_number} received. "
        f"Total ${order.total:.2f}. Status: {order.get_status_display()}."
    )
    return {
        "email": _send_email_safe(subject, body, order.customer_email),
        "sms": _send_sms_safe(_order_phone(order), sms_text),
    }


def send_return_status_notification(return_request) -> dict:
    subject = f"SPORTIFY Return {return_request.rma_code} — {return_request.status}"
    action_label = "Size Exchange" if return_request.request_type == "exchange" else "Return"
    body = (
        f"Hi {return_request.customer_name},\n\n"
        f"Your {action_label} request ({return_request.rma_code}) for order "
        f"{return_request.order_number} ({return_request.product_name}) is now: "
        f"{return_request.status}.\n\n"
        "Thank you for choosing SPORTIFY."
    )
    return {
        "email": _send_email_safe(subject, body, return_request.customer_email),
        "sms": False,
    }


def send_gift_card_notification(gift_card) -> dict:
    subject = f"You received a ${gift_card.initial_amount:.2f} SPORTIFY Digital Gift Card"
    note_line = f"\nMessage: \"{gift_card.message}\"\n" if gift_card.message else "\n"
    body = (
        f"Hi {gift_card.recipient_name},\n\n"
        f"{gift_card.sender_name} sent you a SPORTIFY Digital Gift Card "
        f"worth ${gift_card.initial_amount:.2f}.\n"
        f"Your Code: {gift_card.code}\n"
        f"{note_line}\n"
        "Redeem this code at checkout on SPORTIFY."
    )
    return {
        "email": _send_email_safe(subject, body, gift_card.recipient_email),
        "sms": False,
    }


def send_back_in_stock_notification(alert) -> dict:
    subject = f"Back in Stock: {alert.product_name} ({alert.size})"
    body = (
        f"Good news!\n\n"
        f"{alert.product_name} (SKU {alert.product_sku}, Size {alert.size}) "
        "is now back in stock on SPORTIFY.\n\n"
        "Visit the store soon before it sells out again."
    )
    return {
        "email": _send_email_safe(subject, body, alert.email),
        "sms": False,
    }


def send_password_reset_notification(email: str, reset_url: str) -> dict:
    subject = "Reset your SPORTIFY password"
    body = (
        "Hi,\n\n"
        "We received a request to reset your SPORTIFY password.\n"
        f"Click the secure link below to choose a new password:\n{reset_url}\n\n"
        "If you did not request this, you can safely ignore this email."
    )
    return {
        "email": _send_email_safe(subject, body, email),
        "sms": False,
    }


def send_support_reply_notification(support_msg) -> dict:
    subject = f"SPORTIFY Support Reply — {support_msg.topic}"
    body = (
        f"Hi {support_msg.name},\n\n"
        f"Our support team replied to your message regarding \"{support_msg.topic}\":\n\n"
        f"{support_msg.admin_reply}\n\n"
        "Thank you for reaching out to SPORTIFY."
    )
    return {
        "email": _send_email_safe(subject, body, support_msg.email),
        "sms": False,
    }


def send_order_payment_verified_notification(order, approved: bool, note: str = "") -> dict:
    outcome = "Payment Verified" if approved else "Payment Rejected"
    subject = f"SPORTIFY {outcome} — {order.order_number}"
    note_line = f"\nNote: {note}\n" if note else "\n"
    detail = (
        "Your order is now being prepared for dispatch or pickup."
        if approved
        else "Please review your transaction reference or contact support to reorder."
    )
    body = (
        f"Hi {order.customer_name},\n\n"
        f"{outcome} for order {order.order_number} (${order.total:.2f})."
        f"{note_line}\n{detail}\n\n"
        "Thank you for shopping with SPORTIFY."
    )
    sms_text = (
        f"SPORTIFY: {outcome} for order {order.order_number}. "
        f"Status: {order.get_status_display()}."
    )
    return {
        "email": _send_email_safe(subject, body, order.customer_email),
        "sms": _send_sms_safe(_order_phone(order), sms_text),
    }


def send_order_cancelled_notification(order) -> dict:
    subject = f"SPORTIFY Order Cancelled — {order.order_number}"
    body = (
        f"Hi {order.customer_name},\n\n"
        f"Your order {order.order_number} has been cancelled and reserved items have been returned to stock.\n\n"
        "If you already sent a payment, please contact support@sportify.store with your reference number."
    )
    return {
        "email": _send_email_safe(subject, body, order.customer_email),
        "sms": _send_sms_safe(
            _order_phone(order),
            f"SPORTIFY: Order {order.order_number} has been cancelled.",
        ),
    }

