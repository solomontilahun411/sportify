from decimal import Decimal
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import Coupon


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def validate_coupon(request):
    code = str(request.data.get("code", "")).strip().upper()
    subtotal = Decimal(str(request.data.get("subtotal", "0")))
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
        }
    )
