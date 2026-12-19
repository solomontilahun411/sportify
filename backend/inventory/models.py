from django.db import models
from products.models import ProductVariant


class InventoryMovement(models.Model):
    REASON_CHOICES = (
        ("restock", "Restock"),
        ("order", "Order Allocation"),
        ("return", "Customer Return"),
        ("adjustment", "Manual Adjustment"),
    )

    variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, related_name="movements")
    delta = models.IntegerField()
    reason = models.CharField(max_length=24, choices=REASON_CHOICES)
    note = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
