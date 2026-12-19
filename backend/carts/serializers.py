from rest_framework import serializers
from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="variant.product.name", read_only=True)
    unit_price = serializers.DecimalField(
        source="variant.product.price", max_digits=10, decimal_places=2, read_only=True
    )
    size = serializers.CharField(source="variant.size", read_only=True)
    color = serializers.CharField(source="variant.color_name", read_only=True)

    class Meta:
        model = CartItem
        fields = ("id", "variant", "product_name", "size", "color", "unit_price", "quantity")


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ("id", "items", "updated_at")
