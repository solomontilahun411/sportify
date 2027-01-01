from rest_framework import serializers
from .models import Product, ProductImage, ProductVariant


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ("id", "image_url", "alt_text", "is_primary", "sort_order")


class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ("id", "size", "color_name", "color_hex", "stock")


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = (
            "id",
            "sku",
            "slug",
            "name",
            "subtitle",
            "description",
            "category",
            "category_name",
            "sport",
            "gender",
            "price",
            "original_price",
            "cost_price",
            "discount_percent",
            "is_new",
            "is_featured",
            "is_trending",
            "specs",
            "images",
            "variants",
            "created_at",
        )

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        is_admin = bool(
            user
            and user.is_authenticated
            and (getattr(user, "is_staff", False) or getattr(user, "role", "") == "admin")
        )
        if not is_admin:
            data.pop("cost_price", None)
        return data
