from decimal import Decimal
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import generics, permissions, serializers, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from config.notifications import (
    send_password_reset_notification,
    send_support_reply_notification,
)
from .models import (
    Address,
    NewsletterSubscriber,
    StoreSettings,
    SupportMessage,
    User,
    UserProfile,
)
from .permissions import IsAdminRole
from .serializers import AddressSerializer, RegisterSerializer, UserSerializer

POINTS_PER_UNIT = 100
DISCOUNT_PER_UNIT = Decimal("5.00")


class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer


class MeView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class AddressViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AddressSerializer

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SupportMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportMessage
        fields = [
            "id",
            "name",
            "email",
            "topic",
            "order_number",
            "message",
            "status",
            "admin_reply",
            "replied_at",
            "created_at",
        ]
        read_only_fields = ["id", "replied_at", "created_at"]

    def validate_message(self, value: str) -> str:
        clean = value.strip()
        if len(clean) < 5:
            raise serializers.ValidationError("Message must be at least 5 characters.")
        return clean


class SupportMessageViewSet(viewsets.ModelViewSet):
    serializer_class = SupportMessageSerializer
    queryset = SupportMessage.objects.all()

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def create(self, request, *args, **kwargs):
        data = {
            "name": str(request.data.get("name", "")).strip(),
            "email": str(request.data.get("email", "")).strip(),
            "topic": str(request.data.get("topic", "Order Support")).strip() or "Order Support",
            "order_number": str(request.data.get("order_number", "")).strip(),
            "message": str(request.data.get("message", "")).strip(),
        }
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save(status="open")
        return Response(self.get_serializer(instance).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        changed = False
        reply_sent = False

        if "status" in request.data:
            next_status = str(request.data.get("status", "")).strip()
            if next_status not in ("open", "in_progress", "resolved"):
                return Response(
                    {"detail": "Invalid status value."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            instance.status = next_status
            changed = True

        if "admin_reply" in request.data:
            reply_text = str(request.data.get("admin_reply", "")).strip()
            if reply_text and reply_text != instance.admin_reply:
                instance.admin_reply = reply_text
                instance.replied_at = timezone.now()
                if instance.status == "open":
                    instance.status = "resolved"
                changed = True
                reply_sent = True

        if changed:
            instance.save()
            if reply_sent:
                send_support_reply_notification(instance)

        return Response(self.get_serializer(instance).data)


def _trusted_frontend_base_url() -> str:
    origins = getattr(settings, "CORS_ALLOWED_ORIGINS", [])
    for origin in origins:
        cleaned = str(origin).strip().rstrip("/")
        if cleaned.startswith("https://"):
            return cleaned
    if origins:
        return str(origins[0]).strip().rstrip("/")
    return "http://localhost:3000"


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def password_reset_request(request):
    email = str(request.data.get("email", "")).strip().lower()
    if email and "@" in email:
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = f"{_trusted_frontend_base_url()}/account?reset_uid={uid}&reset_token={token}"
            send_password_reset_notification(user.email, reset_url)

    return Response(
        {
            "detail": (
                "If an account exists for that email address, a password reset link "
                "has been sent."
            )
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def password_reset_confirm(request):
    uid_b64 = str(request.data.get("uid", "")).strip()
    token = str(request.data.get("token", "")).strip()
    new_password = str(request.data.get("new_password", ""))

    if not uid_b64 or not token:
        return Response(
            {"detail": "Reset link is missing required parameters."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if len(new_password) < 8:
        return Response(
            {"detail": "New password must be at least 8 characters long."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        user_id = force_str(urlsafe_base64_decode(uid_b64))
        user = User.objects.get(pk=user_id, is_active=True)
    except (User.DoesNotExist, ValueError, TypeError):
        return Response(
            {"detail": "Invalid or expired password reset link."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not default_token_generator.check_token(user, token):
        return Response(
            {"detail": "Invalid or expired password reset link."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])
    return Response({"detail": "Your password has been updated. You can now sign in."})


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def redeem_club_points(request):
    try:
        requested = int(request.data.get("points", 0))
        order_amount = Decimal(str(request.data.get("order_amount", "0")))
    except (ValueError, TypeError, ArithmeticError):
        return Response(
            {"detail": "Invalid points or order amount."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if requested < POINTS_PER_UNIT or requested % POINTS_PER_UNIT != 0:
        return Response(
            {"detail": f"Points must be redeemed in increments of {POINTS_PER_UNIT}."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if order_amount <= 0:
        return Response(
            {"detail": "Order amount must be greater than zero."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    max_discount = (order_amount * Decimal("0.50")).quantize(Decimal("0.01"))
    discount = (Decimal(requested // POINTS_PER_UNIT) * DISCOUNT_PER_UNIT).quantize(
        Decimal("0.01")
    )
    if discount > max_discount:
        return Response(
            {"detail": "Points redemption cannot exceed 50% of the order amount."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        profile, _ = UserProfile.objects.select_for_update().get_or_create(user=request.user)
        if profile.club_points < requested:
            return Response(
                {"detail": "Insufficient Sportify Club points."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        profile.club_points -= requested
        profile.save(update_fields=["club_points", "updated_at"])

    return Response(
        {
            "redeemed_points": requested,
            "discount_amount": str(discount),
            "remaining_points": profile.club_points,
        },
        status=status.HTTP_200_OK,
    )


class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = [
            "id",
            "usd_to_etb_rate",
            "usd_to_eur_rate",
            "telebirr_name",
            "telebirr_phone",
            "cbe_account_name",
            "cbe_account_number",
            "pickup_address",
            "pickup_hours",
            "free_shipping_threshold_usd",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]

    def validate_usd_to_etb_rate(self, value: Decimal) -> Decimal:
        if value < Decimal("1") or value > Decimal("5000"):
            raise serializers.ValidationError("ETB rate must be between 1 and 5000.")
        return value

    def validate_usd_to_eur_rate(self, value: Decimal) -> Decimal:
        if value < Decimal("0.1") or value > Decimal("20"):
            raise serializers.ValidationError("EUR rate must be between 0.1 and 20.")
        return value

    def validate_free_shipping_threshold_usd(self, value: Decimal) -> Decimal:
        if value < Decimal("0") or value > Decimal("10000"):
            raise serializers.ValidationError(
                "Free shipping threshold must be between 0 and 10000."
            )
        return value


@api_view(["GET", "PATCH", "PUT"])
@permission_classes([permissions.AllowAny])
def store_settings_view(request):
    instance = StoreSettings.get_solo()
    if request.method == "GET":
        return Response(StoreSettingsSerializer(instance).data, status=status.HTTP_200_OK)

    if not IsAdminRole().has_permission(request, None):
        if not (request.user and request.user.is_authenticated):
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response(
            {"detail": "Admin permission required."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = StoreSettingsSerializer(instance, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=status.HTTP_200_OK)


class NewsletterSubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ["id", "email", "source", "is_active", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_email(self, value: str) -> str:
        clean = value.strip().lower()
        if not clean or "@" not in clean:
            raise serializers.ValidationError("Enter a valid email address.")
        return clean


class NewsletterSubscriberViewSet(viewsets.ModelViewSet):
    serializer_class = NewsletterSubscriberSerializer
    queryset = NewsletterSubscriber.objects.all()

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def create(self, request, *args, **kwargs):
        email = str(request.data.get("email", "")).strip().lower()
        source = str(request.data.get("source", "footer")).strip()[:60] or "footer"
        if not email or "@" not in email or len(email) > 254:
            return Response(
                {"detail": "Please provide a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(data={"email": email, "source": source})
        existing = NewsletterSubscriber.objects.filter(email=email).first()
        if existing:
            if not existing.is_active:
                existing.is_active = True
                existing.source = source
                existing.save(update_fields=["is_active", "source"])
            return Response(
                {"detail": "Thank you for joining the Sportify Club!"},
                status=status.HTTP_200_OK,
            )
        serializer.is_valid(raise_exception=True)
        serializer.save(is_active=True)
        return Response(
            {"detail": "Thank you for joining the Sportify Club!"},
            status=status.HTTP_201_CREATED,
        )

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        if "is_active" in request.data:
            raw = request.data.get("is_active")
            if isinstance(raw, bool):
                instance.is_active = raw
            else:
                instance.is_active = str(raw).strip().lower() in ("true", "1", "yes")
            instance.save(update_fields=["is_active"])
        return Response(self.get_serializer(instance).data, status=status.HTTP_200_OK)

