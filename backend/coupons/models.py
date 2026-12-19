from django.db import models


class Coupon(models.Model):
    DISCOUNT_TYPES = (
        ("percent", "Percent Off"),
        ("fixed", "Fixed Amount"),
        ("shipping", "Free Shipping"),
    )

    code = models.CharField(max_length=40, unique=True)
    discount_type = models.CharField(max_length=16, choices=DISCOUNT_TYPES)
    value = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    min_subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return self.code
