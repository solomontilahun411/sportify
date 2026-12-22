from rest_framework import permissions, serializers, status, viewsets
from rest_framework.response import Response
from .models import Wishlist


class WishlistSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)
    price = serializers.DecimalField(source="product.price", max_digits=10, decimal_places=2, read_only=True)
    original_price = serializers.DecimalField(
        source="product.original_price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
        allow_null=True,
    )
    product_image = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()

    class Meta:
        model = Wishlist
        fields = (
            "id",
            "product",
            "product_name",
            "product_slug",
            "price",
            "original_price",
            "product_image",
            "in_stock",
            "created_at",
        )

    def get_product_image(self, obj) -> str:
        img = obj.product.images.filter(is_primary=True).first() or obj.product.images.first()
        return img.image_url if img else ""

    def get_in_stock(self, obj) -> bool:
        return obj.product.variants.filter(stock__gt=0).exists()


class WishlistViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = WishlistSerializer

    def get_queryset(self):
        return (
            Wishlist.objects.filter(user=self.request.user)
            .select_related("product")
            .prefetch_related("product__images", "product__variants")
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data["product"]
        item, created = Wishlist.objects.get_or_create(user=request.user, product=product)
        output = self.get_serializer(item)
        return Response(output.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
