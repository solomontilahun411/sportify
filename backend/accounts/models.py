from decimal import Decimal
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = (
        ("customer", "Customer"),
        ("admin", "Admin"),
    )

    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="customer")
    phone = models.CharField(max_length=32, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        indexes = [models.Index(fields=["email"]), models.Index(fields=["role"])]

    def __str__(self) -> str:
        return self.email


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    club_points = models.PositiveIntegerField(default=0)
    avatar_url = models.URLField(blank=True)
    newsletter_opt_in = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"Profile<{self.user.email}>"


class Address(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=40, default="Home")
    full_name = models.CharField(max_length=120)
    street = models.CharField(max_length=255)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100, blank=True)
    postal_code = models.CharField(max_length=24)
    country = models.CharField(max_length=100, default="Ethiopia")
    phone = models.CharField(max_length=32, blank=True)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Addresses"
        indexes = [models.Index(fields=["user", "is_default"])]

    def __str__(self) -> str:
        return f"{self.label} — {self.city}"


class SupportMessage(models.Model):
    STATUS_CHOICES = (
        ("open", "Open"),
        ("in_progress", "In Progress"),
        ("resolved", "Resolved"),
    )

    name = models.CharField(max_length=120)
    email = models.EmailField()
    topic = models.CharField(max_length=80, default="Order Support")
    order_number = models.CharField(max_length=40, blank=True)
    message = models.TextField(max_length=2000)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    admin_reply = models.TextField(blank=True, max_length=2000)
    replied_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Support<{self.topic} from {self.email}>"


class StoreSettings(models.Model):
    usd_to_etb_rate = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("128.00")
    )
    usd_to_eur_rate = models.DecimalField(
        max_digits=10, decimal_places=4, default=Decimal("0.9200")
    )
    telebirr_name = models.CharField(max_length=120, default="SPORTIFY Athletics")
    telebirr_phone = models.CharField(max_length=40, default="+251 911 234 567")
    cbe_account_name = models.CharField(max_length=120, default="SPORTIFY Athletics PLC")
    cbe_account_number = models.CharField(max_length=60, default="1000123456789")
    pickup_address = models.CharField(
        max_length=255,
        default="SPORTIFY Flagship Store, Bole Medhanialem, Edna Mall Road, Addis Ababa",
    )
    pickup_hours = models.CharField(
        max_length=160,
        default="Mon–Sat 9:00 AM – 8:00 PM · Sun 11:00 AM – 6:00 PM",
    )
    free_shipping_threshold_usd = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("100.00")
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Store settings"

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self) -> str:
        return f"StoreSettings<ETB={self.usd_to_etb_rate}, EUR={self.usd_to_eur_rate}>"


class NewsletterSubscriber(models.Model):
    email = models.EmailField(unique=True)
    source = models.CharField(max_length=60, default="footer")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["email"]), models.Index(fields=["is_active"])]

    def __str__(self) -> str:
        return f"Subscriber<{self.email}>"

