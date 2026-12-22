from rest_framework import permissions, serializers, viewsets
from accounts.permissions import IsAdminRole
from .models import Review


class IsReviewOwnerOrAdmin(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_staff or getattr(user, "role", "") == "admin":
            return True
        return obj.user_id == user.id


class ReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="user.first_name", read_only=True)

    class Meta:
        model = Review
        fields = (
            "id",
            "product",
            "author_name",
            "rating",
            "title",
            "comment",
            "verified_purchase",
            "status",
            "created_at",
        )
        read_only_fields = ("verified_purchase", "status")


class ReviewModerationSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="user.first_name", read_only=True)

    class Meta:
        model = Review
        fields = (
            "id",
            "product",
            "author_name",
            "rating",
            "title",
            "comment",
            "verified_purchase",
            "status",
            "created_at",
        )


class ReviewViewSet(viewsets.ModelViewSet):
    def _is_admin(self) -> bool:
        user = self.request.user
        return bool(user and user.is_authenticated and (user.is_staff or getattr(user, "role", "") == "admin"))

    def get_serializer_class(self):
        if self._is_admin() and self.action in ("update", "partial_update"):
            return ReviewModerationSerializer
        return ReviewSerializer

    def get_queryset(self):
        qs = Review.objects.select_related("user", "product")
        include_hidden = self.request.query_params.get("include_hidden", "").lower() == "true"
        if not (self._is_admin() and (include_hidden or self.action in ("retrieve", "update", "partial_update", "destroy"))):
            qs = qs.filter(status="approved")
        product_id = self.request.query_params.get("product")
        if product_id:
            qs = qs.filter(product_id=product_id)
        return qs

    def get_permissions(self):
        if self.action == "create":
            return [permissions.IsAuthenticated()]
        if self.action in ("update", "partial_update", "destroy"):
            return [permissions.IsAuthenticated(), IsReviewOwnerOrAdmin()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, status="approved")
