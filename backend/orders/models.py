from decimal import Decimal
from django.conf import settings
from django.db import models
from products.models import ProductVariant


class Order(models.Model):
    STATUS_CHOICES = (
        ("pending_payment", "Pending Payment"),
        ("processing", "Processing"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    )

    order_number = models.CharField(max_length=24, unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="orders")
    customer_email = models.EmailField()
    customer_name = models.CharField(max_length=120)
    shipping_address = models.JSONField()
    delivery_method = models.CharField(max_length=24, default="standard")
    delivery_zone = models.CharField(max_length=40, blank=True, default="")
    pickup_location = models.CharField(max_length=200, blank=True, default="")
    payment_method = models.CharField(max_length=32, blank=True, default="")
    payment_reference = models.CharField(max_length=80, blank=True, default="")
    payment_status = models.CharField(
        max_length=48, blank=True, default="Awaiting Provider Verification"
    )
    payment_note = models.CharField(max_length=240, blank=True, default="")
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="pending_payment")
    coupon_code = models.CharField(max_length=40, blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    points_redeemed = models.PositiveIntegerField(default=0)
    points_discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    stock_restored = models.BooleanField(default=False)
    tracking_number = models.CharField(max_length=48, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["order_number"]), models.Index(fields=["status"])]

    def __str__(self) -> str:
        return self.order_number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey(ProductVariant, on_delete=models.PROTECT)
    product_name = models.CharField(max_length=140)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()


class ReturnRequest(models.Model):
    TYPE_CHOICES = (
        ("return", "Return & Refund"),
        ("exchange", "Size Exchange"),
    )
    STATUS_CHOICES = (
        ("Requested", "Requested"),
        ("Approved", "Approved"),
        ("In Transit", "In Transit"),
        ("Completed", "Completed"),
        ("Rejected", "Rejected"),
    )

    rma_code = models.CharField(max_length=24, unique=True)
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name="return_requests")
    order_number = models.CharField(max_length=24)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="return_requests")
    customer_name = models.CharField(max_length=120)
    customer_email = models.EmailField()
    product_id = models.CharField(max_length=64)
    product_name = models.CharField(max_length=160)
    product_image = models.URLField(max_length=500, blank=True)
    color = models.CharField(max_length=80, blank=True)
    original_size = models.CharField(max_length=40)
    exchange_size = models.CharField(max_length=40, blank=True)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    request_type = models.CharField(max_length=16, choices=TYPE_CHOICES)
    reason = models.CharField(max_length=160)
    note = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="Requested")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["order_number"]), models.Index(fields=["status"])]

    def __str__(self) -> str:
        return f"{self.rma_code} ({self.order_number})"


class GiftCard(models.Model):
    code = models.CharField(max_length=32, unique=True)
    initial_amount = models.DecimalField(max_digits=10, decimal_places=2)
    balance = models.DecimalField(max_digits=10, decimal_places=2)
    recipient_name = models.CharField(max_length=120)
    recipient_email = models.EmailField()
    sender_name = models.CharField(max_length=120, default="A Friend")
    message = models.CharField(max_length=220, blank=True)
    active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="issued_gift_cards",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["code"]), models.Index(fields=["active"])]

    def __str__(self) -> str:
        return f"{self.code} (${self.balance})"


class GiftCardRedemption(models.Model):
    gift_card = models.ForeignKey(GiftCard, on_delete=models.CASCADE, related_name="redemptions")
    order_number = models.CharField(max_length=32)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class BulkOrderInquiry(models.Model):
    STATUS_CHOICES = (
        ("new", "New"),
        ("quoted", "Quoted"),
        ("approved", "Approved"),
        ("completed", "Completed"),
        ("declined", "Declined"),
    )

    reference_code = models.CharField(max_length=24, unique=True)
    organization_name = models.CharField(max_length=160)
    contact_name = models.CharField(max_length=120)
    contact_email = models.EmailField()
    contact_phone = models.CharField(max_length=40, blank=True)
    city = models.CharField(max_length=100, default="Addis Ababa")
    product_category = models.CharField(max_length=80, default="Team Apparel")
    quantity = models.PositiveIntegerField(default=10)
    unit_price_estimate = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    discount_percent = models.PositiveSmallIntegerField(default=0)
    estimated_total = models.DecimalField(
        max_digits=12, decimal_places=2, default=Decimal("0.00")
    )
    quoted_total = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    size_breakdown = models.CharField(max_length=300, blank=True)
    customization_notes = models.TextField(max_length=1500, blank=True)
    target_date = models.CharField(max_length=40, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="new")
    admin_notes = models.TextField(max_length=1500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status"]), models.Index(fields=["reference_code"])]

    def __str__(self) -> str:
        return f"{self.reference_code} — {self.organization_name} ({self.quantity})"


