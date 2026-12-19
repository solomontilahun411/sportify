from rest_framework import serializers, viewsets
from accounts.permissions import IsAdminRole
from products.models import ProductVariant
from .models import InventoryMovement


class LowStockSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source="product.sku", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ProductVariant
        fields = ("id", "sku", "product_name", "size", "color_name", "stock")


class InventoryMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryMovement
        fields = "__all__"


class LowStockViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdminRole]
    serializer_class = LowStockSerializer

    def get_queryset(self):
        return ProductVariant.objects.filter(stock__lte=12).select_related("product").order_by("stock")
