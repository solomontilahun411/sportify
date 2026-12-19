from rest_framework import permissions, serializers, status, viewsets
from rest_framework.response import Response
from accounts.permissions import IsAdminRole
from .models import Order, OrderItem
from .services import create_order_from_cart


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ("id", "product_name", "unit_price", "quantity")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = "__all__"
        read_only_fields = ("order_number", "subtotal", "discount", "shipping_cost", "total", "user")


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or getattr(user, "role", "") == "admin":
            return Order.objects.prefetch_related("items")
        return Order.objects.filter(user=user).prefetch_related("items")

    def get_permissions(self):
        if self.action in ("update", "partial_update", "destroy"):
            return [IsAdminRole()]
        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        order = create_order_from_cart(
            user=request.user,
            shipping_address=request.data.get("shipping_address", {}),
            delivery_method=request.data.get("delivery_method", "standard"),
            coupon_code=request.data.get("coupon_code", ""),
        )
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
