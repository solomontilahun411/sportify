import re
from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import IsAdminRole
from config.notifications import send_back_in_stock_notification
from products.models import ProductVariant
from .models import InventoryMovement, StockAlert

DEFAULT_LOW_STOCK_THRESHOLD = 10
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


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


class StockAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockAlert
        fields = (
            "id",
            "product_id",
            "product_name",
            "product_sku",
            "size",
            "email",
            "notified",
            "notified_at",
            "created_at",
        )
        read_only_fields = ("id", "notified", "notified_at", "created_at")


class StockAlertViewSet(viewsets.ModelViewSet):
    serializer_class = StockAlertSerializer
    queryset = StockAlert.objects.all()

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def create(self, request, *args, **kwargs):
        data = request.data
        email = str(data.get("email", "")).strip().lower()
        product_id = str(data.get("product_id", "")).strip()[:64]
        product_name = str(data.get("product_name", "")).strip()[:160]
        product_sku = str(data.get("product_sku", "")).strip()[:64]
        size = str(data.get("size", "One Size")).strip()[:40] or "One Size"

        if not EMAIL_RE.match(email):
            return Response({"detail": "Please provide a valid email address."}, status=status.HTTP_400_BAD_REQUEST)
        if not product_id or not product_name:
            return Response({"detail": "Product details are required."}, status=status.HTTP_400_BAD_REQUEST)

        existing = StockAlert.objects.filter(
            product_id=product_id,
            size=size,
            email=email,
        ).first()
        if existing:
            return Response(
                {"detail": "You are already subscribed for this size."},
                status=status.HTTP_409_CONFLICT,
            )

        alert = StockAlert.objects.create(
            product_id=product_id,
            product_name=product_name,
            product_sku=product_sku or product_id,
            size=size,
            email=email,
        )
        return Response(StockAlertSerializer(alert).data, status=status.HTTP_201_CREATED)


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
    """Atomically adjust or set variant stock, record audit movement, and trigger restock alerts."""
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

    restocked_sku = None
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
        if previous_stock == 0 and next_stock > 0:
            restocked_sku = target.product.sku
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

    alerts_notified = 0
    if restocked_sku:
        pending_alerts = StockAlert.objects.filter(product_sku=restocked_sku, notified=False)
        for alert in pending_alerts:
            res = send_back_in_stock_notification(alert)
            if res.get("email") or res.get("sms"):
                alert.notified = True
                alert.notified_at = timezone.now()
                alert.save(update_fields=["notified", "notified_at"])
                alerts_notified += 1

    return Response(
        {"updated": updated, "stock": updated[0]["stock"], "alerts_notified": alerts_notified},
        status=status.HTTP_200_OK,
    )
