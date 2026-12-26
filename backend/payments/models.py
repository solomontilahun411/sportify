from django.db import models
from orders.models import Order


class Payment(models.Model):
    PROVIDER_CHOICES = (
        ("chapa", "Chapa (ETB)"),
        ("telebirr", "Telebirr (ETB)"),
        ("cbe_birr", "CBE Birr / Bank Transfer (ETB)"),
        ("stripe", "Stripe / International Card"),
        ("paypal", "PayPal (International)"),
        ("cod", "Cash on Delivery"),
    )
    STATUS_CHOICES = (
        ("pending", "Pending Verification"),
        ("succeeded", "Succeeded"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
    )

    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name="payment")
    provider = models.CharField(max_length=24, choices=PROVIDER_CHOICES)
    provider_reference = models.CharField(max_length=120, blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=8, default="USD")
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"Payment<{self.order.order_number} · {self.status}>"
