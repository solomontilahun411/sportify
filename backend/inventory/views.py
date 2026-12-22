from django.db import transaction
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import IsAdminRole
from products.models import ProductVariant
from .models import InventoryMovement

DEFAULT_LOW_STOCK_THRESHOLD = 10


class LowStockSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source="product.sku", read_only=True)
    product_id = serializers.IntegerField(source="product.id", read_only=True)
    product_name = serializers.CharField(source="product.name", read_only=True)

    class Meta:
        model = ProductVariant
        fields = ("id", "product_id", "sku", "product_name", "size", "color_name", "stock")


class InventoryMovementSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source="variant.product.sku", read_only=True)
    product_name = serializers.CharField(source="variant.product.name", read_only=True)

    class Meta:
        model = InventoryMovement
        fields = ("id", "variant", "sku", "product_name", "delta", "reason", "note", "created_at")


class LowStockViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdminRole]
    serializer_class = LowStockSerializer

    def get_queryset(self):
        raw_threshold = self.request.query_params.get("threshold", str(DEFAULT_LOW_STOCK_THRESHOLD))
        try:
            threshold = max(0, min(1000, int(raw_threshold)))
        except (TypeError, ValueError):
            threshold = DEFAULT_LOW_STOCK_THRESHOLD
        return ProductVariant.objects.filter(stock__lte=threshold).select_related("product").order_by("stock")


class InventoryMovementViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdminRole]
    serializer_class = InventoryMovementSerializer
    queryset = InventoryMovement.objects.select_related("variant", "variant__product").order_by("-created_at")


@api_view(["POST"])
@permission_classes([IsAdminRole])
def adjust_inventory(request):
    """Atomically adjust or set variant stock and record an InventoryMovement audit entry."""
    variant_id = request.data.get("variant_id")
    product_id = request.data.get("product_id")
    raw_delta = request.data.get("delta")
    raw_set_stock = request.data.get("set_stock")
    reason = str(request.data.get("reason", "adjustment"))
    note = str(request.data.get("note", ""))[:200]

    valid_reasons = {choice[0] for choice in InventoryMovement.REASON_CHOICES}
    if reason not in valid_reasons:
        reason = "adjustment"

    if raw_delta is None and raw_set_stock is None:
        return Response(
            {"detail": "Provide either 'delta' or 'set_stock'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        if variant_id is not None:
            variant = ProductVariant.objects.select_for_update().select_related("product").filter(id=variant_id).first()
            if not variant:
                return Response({"detail": "Variant not found."}, status=status.HTTP_404_NOT_FOUND)
            variants = [variant]
        elif product_id is not None:
            variants = list(
                ProductVariant.objects.select_for_update()
                .select_related("product")
                .filter(product_id=product_id)
                .order_by("id")
            )
            if not variants:
                return Response({"detail": "No variants found for this product."}, status=status.HTTP_404_NOT_FOUND)
        else:
            return Response(
                {"detail": "Provide either 'variant_id' or 'product_id'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        updated = []
        target = variants[0]
        previous_stock = target.stock

        if raw_set_stock is not None:
            try:
                next_stock = max(0, int(raw_set_stock))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid set_stock value."}, status=status.HTTP_400_BAD_REQUEST)
            applied_delta = next_stock - previous_stock
        else:
            try:
                requested_delta = int(raw_delta)
            except (TypeError, ValueError):
                return Response({"detail": "Invalid delta value."}, status=status.HTTP_400_BAD_REQUEST)
            next_stock = max(0, previous_stock + requested_delta)
            applied_delta = next_stock - previous_stock

        target.stock = next_stock
        target.save(update_fields=["stock"])
        movement = InventoryMovement.objects.create(
            variant=target,
            delta=applied_delta,
            reason="restock" if applied_delta > 0 and reason == "adjustment" else reason,
            note=note,
        )
        updated.append(
            {
                "variant_id": target.id,
                "product_id": target.product_id,
                "sku": target.product.sku,
                "stock": target.stock,
                "delta": applied_delta,
                "movement_id": movement.id,
            }
        )

    return Response({"updated": updated, "stock": updated[0]["stock"]}, status=status.HTTP_200_OK)
