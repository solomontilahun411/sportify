from decimal import Decimal, InvalidOperation
from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import IsAdminRole
from .models import Coupon


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ("id", "code", "discount_type", "value", "min_subtotal", "active", "expires_at")

    def validate_code(self, value: str) -> str:
        normalized = value.strip().upper()
        if len(normalized) < 3:
            raise serializers.ValidationError("Promo code must be at least 3 characters.")
        return normalized

    def validate_value(self, value: Decimal) -> Decimal:
        if value < 0:
            raise serializers.ValidationError("Discount value cannot be negative.")
        return value

    def validate_min_subtotal(self, value: Decimal) -> Decimal:
        if value < 0:
            raise serializers.ValidationError("Minimum subtotal cannot be negative.")
        return value


class CouponViewSet(viewsets.ModelViewSet):
    """Admin-only CRUD endpoint for managing store promo codes."""

    queryset = Coupon.objects.all().order_by("-active", "code")
    serializer_class = CouponSerializer
    permission_classes = [IsAdminRole]


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def validate_coupon(request):
    code = str(request.data.get("code", "")).strip().upper()
    if not code:
        return Response({"valid": False, "detail": "Coupon code is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        subtotal = Decimal(str(request.data.get("subtotal", "0")))
    except (InvalidOperation, ValueError):
        return Response({"valid": False, "detail": "Invalid subtotal amount."}, status=status.HTTP_400_BAD_REQUEST)

    if subtotal < 0:
        return Response({"valid": False, "detail": "Subtotal cannot be negative."}, status=status.HTTP_400_BAD_REQUEST)

    coupon = Coupon.objects.filter(code=code, active=True).first()
    if not coupon:
        return Response({"valid": False, "detail": "Coupon not found."}, status=status.HTTP_404_NOT_FOUND)
    if coupon.expires_at and coupon.expires_at < timezone.now():
        return Response({"valid": False, "detail": "Coupon has expired."}, status=status.HTTP_400_BAD_REQUEST)
    if subtotal < coupon.min_subtotal:
        return Response(
            {"valid": False, "detail": f"Requires minimum subtotal of ${coupon.min_subtotal}."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(
        {
            "valid": True,
            "code": coupon.code,
            "discount_type": coupon.discount_type,
            "value": str(coupon.value),
            "min_subtotal": str(coupon.min_subtotal),
        }
    )
