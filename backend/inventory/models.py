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


class StockAlert(models.Model):
    product_id = models.CharField(max_length=64)
    product_name = models.CharField(max_length=160)
    product_sku = models.CharField(max_length=64)
    size = models.CharField(max_length=40, default="One Size")
    email = models.EmailField()
    notified = models.BooleanField(default=False)
    notified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = ("product_id", "size", "email")
        indexes = [models.Index(fields=["product_sku", "notified"])]

    def __str__(self) -> str:
        return f"StockAlert<{self.product_sku} {self.size} → {self.email}>"

