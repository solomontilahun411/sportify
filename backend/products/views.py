from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.response import Response
from accounts.permissions import IsAdminRole
from .filters import ProductFilter
from .models import Product, ProductQuestion
from .serializers import ProductSerializer


class ProductQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductQuestion
        fields = [
            "id",
            "product_id",
            "author_name",
            "author_email",
            "question",
            "answer",
            "answered_by",
            "is_published",
            "created_at",
            "answered_at",
        ]
        read_only_fields = ["id", "answered_by", "created_at", "answered_at"]
        extra_kwargs = {
            "author_email": {"write_only": True, "required": False},
        }

    def validate_question(self, value: str) -> str:
        clean = value.strip()
        if len(clean) < 5:
            raise serializers.ValidationError("Question must be at least 5 characters.")
        return clean


class ProductViewSet(viewsets.ModelViewSet):
    queryset = (
        Product.objects.filter(is_active=True)
        .select_related("category")
        .prefetch_related("images", "variants")
    )
    serializer_class = ProductSerializer
    lookup_field = "slug"
    filterset_class = ProductFilter
    search_fields = ["name", "subtitle", "description", "sku"]
    ordering_fields = ["price", "created_at"]

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsAdminRole()]
        return [permissions.AllowAny()]


class ProductQuestionViewSet(viewsets.ModelViewSet):
    serializer_class = ProductQuestionSerializer
    queryset = ProductQuestion.objects.all()

    def get_permissions(self):
        if self.action in ("list", "retrieve", "create"):
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        qs = ProductQuestion.objects.all()
        product_id = self.request.query_params.get("product_id", "").strip()
        if product_id:
            qs = qs.filter(product_id=product_id)
        user = self.request.user
        is_admin = bool(
            user
            and user.is_authenticated
            and (user.is_staff or getattr(user, "role", "") == "admin")
        )
        if not is_admin:
            qs = qs.filter(is_published=True)
        return qs

    def create(self, request, *args, **kwargs):
        data = {
            "product_id": str(request.data.get("product_id", "")).strip(),
            "author_name": str(request.data.get("author_name", "")).strip(),
            "author_email": str(request.data.get("author_email", "")).strip(),
            "question": str(request.data.get("question", "")).strip(),
        }
        if not data["product_id"] or not data["author_name"]:
            return Response(
                {"detail": "product_id and author_name are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save(is_published=True)
        return Response(self.get_serializer(instance).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        updates = {}
        if "answer" in request.data:
            answer_text = str(request.data.get("answer", "")).strip()
            instance.answer = answer_text
            if answer_text:
                instance.answered_by = (
                    f"{request.user.first_name} {request.user.last_name}".strip()
                    or "SPORTIFY Team"
                )
                instance.answered_at = timezone.now()
            updates["answer"] = True
        if "is_published" in request.data:
            instance.is_published = bool(request.data.get("is_published"))
            updates["is_published"] = True
        if updates:
            instance.save()
        return Response(self.get_serializer(instance).data)
