from django.db import models
from categories.models import Category


class Product(models.Model):
    GENDER_CHOICES = (
        ("men", "Men"),
        ("women", "Women"),
        ("kids", "Kids"),
        ("unisex", "Unisex"),
    )
    SPORT_CHOICES = (
        ("football", "Football"),
        ("basketball", "Basketball"),
        ("running", "Running"),
        ("gym-training", "Gym & Training"),
        ("tennis", "Tennis"),
        ("outdoor", "Outdoor"),
    )

    sku = models.CharField(max_length=40, unique=True)
    slug = models.SlugField(max_length=140, unique=True)
    name = models.CharField(max_length=140)
    subtitle = models.CharField(max_length=180, blank=True)
    description = models.TextField()
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    sport = models.CharField(max_length=32, choices=SPORT_CHOICES, default="running")
    gender = models.CharField(max_length=16, choices=GENDER_CHOICES, default="unisex")
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    is_new = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    is_trending = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    specs = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["slug"]),
            models.Index(fields=["gender", "sport"]),
            models.Index(fields=["price"]),
        ]

    @property
    def discount_percent(self) -> int:
        if self.original_price and self.original_price > self.price:
            return round(((self.original_price - self.price) / self.original_price) * 100)
        return 0

    def __str__(self) -> str:
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image_url = models.URLField()
    alt_text = models.CharField(max_length=140, blank=True)
    is_primary = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    size = models.CharField(max_length=24)
    color_name = models.CharField(max_length=40)
    color_hex = models.CharField(max_length=12, default="#111111")
    stock = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["product", "size", "color_name"],
                name="unique_product_size_color",
            )
        ]

    def __str__(self) -> str:
        return f"{self.product.sku} ({self.color_name} / {self.size})"


class ProductQuestion(models.Model):
    product_id = models.CharField(max_length=120, db_index=True)
    author_name = models.CharField(max_length=100)
    author_email = models.EmailField(blank=True)
    question = models.TextField(max_length=500)
    answer = models.TextField(blank=True, max_length=1000)
    answered_by = models.CharField(max_length=100, blank=True)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    answered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Q<{self.product_id} by {self.author_name}>"
