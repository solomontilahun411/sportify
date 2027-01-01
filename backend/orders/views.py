from decimal import Decimal, InvalidOperation
import re
import secrets
from django.db import transaction
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import IsAdminRole
from config.notifications import (
    send_gift_card_notification,
    send_return_status_notification,
)
from .models import (
    BulkOrderInquiry,
    GiftCard,
    GiftCardRedemption,
    Order,
    OrderItem,
    ReturnRequest,
)
from .services import (
    cancel_order_with_restock,
    create_order_from_cart,
    restore_order_stock_locked,
)

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _normalize_code(raw: str) -> str:
    return "".join(str(raw or "").upper().split())


def _generate_gift_card_code() -> str:
    for _ in range(20):
        blocks = ["".join(secrets.choice(CODE_ALPHABET) for _ in range(4)) for _ in range(3)]
        code = f"SPT-{'-'.join(blocks)}"
        if not GiftCard.objects.filter(code=code).exists():
            return code
    return f"SPT-{secrets.token_hex(6).upper()}"


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ("id", "product_name", "unit_price", "quantity")


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = "__all__"
        read_only_fields = (
            "order_number",
            "subtotal",
            "discount",
            "points_redeemed",
            "points_discount",
            "shipping_cost",
            "total",
            "stock_restored",
            "payment_method",
            "payment_reference",
            "payment_status",
            "payment_note",
            "user",
        )


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or getattr(user, "role", "") == "admin":
            return Order.objects.prefetch_related("items")
        return Order.objects.filter(user=user).prefetch_related("items")

    def get_permissions(self):
        if self.action in ("update", "partial_update", "destroy", "verify_payment"):
            return [IsAdminRole()]
        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        order = create_order_from_cart(
            user=request.user,
            shipping_address=request.data.get("shipping_address", {}),
            delivery_method=request.data.get("delivery_method", "standard"),
            delivery_zone=request.data.get("delivery_zone", ""),
            pickup_location=request.data.get("pickup_location", ""),
            payment_method=request.data.get("payment_method", ""),
            payment_reference=request.data.get("payment_reference", ""),
            coupon_code=request.data.get("coupon_code", ""),
        )
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        order = self.get_object()
        try:
            updated = cancel_order_with_restock(order_id=order.pk)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(updated).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="verify-payment")
    def verify_payment(self, request, pk=None):
        decision = str(request.data.get("decision", "")).strip().lower()
        note = str(request.data.get("note", "")).strip()[:240]
        if decision not in ("approve", "reject"):
            return Response(
                {"detail": "decision must be 'approve' or 'reject'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from payments.models import Payment
        from config.notifications import send_order_payment_verified_notification

        with transaction.atomic():
            order = Order.objects.select_for_update().get(pk=self.get_object().pk)
            if decision == "approve":
                if order.status == "cancelled":
                    return Response(
                        {"detail": "Cancelled orders cannot have payment approved."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                order.payment_status = "Verified"
                order.payment_note = note
                if order.status == "pending_payment":
                    order.status = "processing"
                order.save(update_fields=["payment_status", "payment_note", "status"])
                Payment.objects.filter(order=order).update(status="succeeded")
            else:
                order.payment_status = "Rejected"
                order.payment_note = note
                if order.status == "pending_payment":
                    order.status = "cancelled"
                    order.save(update_fields=["payment_status", "payment_note", "status"])
                    restore_order_stock_locked(order)
                else:
                    order.save(update_fields=["payment_status", "payment_note"])
                Payment.objects.filter(order=order).update(status="failed")

        send_order_payment_verified_notification(
            order,
            approved=(decision == "approve"),
            note=note,
        )
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


class ReturnRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnRequest
        fields = (
            "id",
            "rma_code",
            "order_number",
            "customer_name",
            "customer_email",
            "product_id",
            "product_name",
            "product_image",
            "color",
            "original_size",
            "exchange_size",
            "quantity",
            "unit_price",
            "request_type",
            "reason",
            "note",
            "status",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "rma_code", "status", "created_at", "updated_at")


class ReturnRequestViewSet(viewsets.ModelViewSet):
    serializer_class = ReturnRequestSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_staff or getattr(user, "role", "") == "admin":
            return ReturnRequest.objects.all()
        return ReturnRequest.objects.filter(user=user)

    def get_permissions(self):
        if self.action in ("update", "partial_update", "destroy"):
            return [IsAdminRole()]
        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        data = request.data
        order_number = str(data.get("order_number", "")).strip()
        product_id = str(data.get("product_id", "")).strip()
        original_size = str(data.get("original_size", "")).strip()
        req_type = str(data.get("request_type", "return")).strip()
        exchange_size = str(data.get("exchange_size", "")).strip()
        reason = str(data.get("reason", "")).strip()

        if req_type not in ("return", "exchange"):
            return Response({"detail": "Invalid request_type."}, status=status.HTTP_400_BAD_REQUEST)
        if not order_number or not product_id or not reason:
            return Response({"detail": "Missing required return details."}, status=status.HTTP_400_BAD_REQUEST)
        if req_type == "exchange" and not exchange_size:
            return Response({"detail": "Replacement size is required for exchanges."}, status=status.HTTP_400_BAD_REQUEST)

        user = request.user
        is_admin = bool(user.is_staff or getattr(user, "role", "") == "admin")
        order = Order.objects.filter(order_number=order_number).first()
        if order and not is_admin and order.user_id != user.id:
            return Response({"detail": "Order does not belong to your account."}, status=status.HTTP_403_FORBIDDEN)
        if order and order.status == "cancelled":
            return Response({"detail": "Cancelled orders are not eligible for returns."}, status=status.HTTP_400_BAD_REQUEST)

        duplicate = ReturnRequest.objects.filter(
            order_number=order_number,
            product_id=product_id,
            original_size=original_size,
        ).exclude(status__in=["Rejected", "Completed"]).exists()
        if duplicate:
            return Response({"detail": "An open return or exchange already exists for this item."}, status=status.HTTP_409_CONFLICT)

        try:
            quantity = max(1, int(data.get("quantity", 1)))
            unit_price = max(Decimal("0.00"), Decimal(str(data.get("unit_price", "0"))))
        except (TypeError, ValueError, InvalidOperation):
            return Response({"detail": "Invalid quantity or unit_price."}, status=status.HTTP_400_BAD_REQUEST)

        rma_code = f"RMA-{secrets.randbelow(90000) + 10000}"
        while ReturnRequest.objects.filter(rma_code=rma_code).exists():
            rma_code = f"RMA-{secrets.randbelow(90000) + 10000}"

        image_url = str(data.get("product_image", "")).strip()
        if image_url and not image_url.startswith(("https://", "http://")):
            image_url = ""

        obj = ReturnRequest.objects.create(
            rma_code=rma_code,
            order=order,
            order_number=order_number,
            user=user,
            customer_name=str(data.get("customer_name") or f"{user.first_name} {user.last_name}".strip() or user.email)[:120],
            customer_email=str(data.get("customer_email") or user.email).strip().lower(),
            product_id=product_id[:64],
            product_name=str(data.get("product_name", "Item"))[:160],
            product_image=image_url[:500],
            color=str(data.get("color", ""))[:80],
            original_size=original_size[:40],
            exchange_size=exchange_size[:40] if req_type == "exchange" else "",
            quantity=quantity,
            unit_price=unit_price,
            request_type=req_type,
            reason=reason[:160],
            note=str(data.get("note", ""))[:300],
            status="Requested",
        )
        send_return_status_notification(obj)
        return Response(ReturnRequestSerializer(obj).data, status=status.HTTP_201_CREATED)

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        next_status = str(request.data.get("status", "")).strip()
        valid_statuses = {choice[0] for choice in ReturnRequest.STATUS_CHOICES}
        if next_status not in valid_statuses:
            return Response({"detail": "Invalid return status."}, status=status.HTTP_400_BAD_REQUEST)
        instance.status = next_status
        instance.save(update_fields=["status", "updated_at"])
        send_return_status_notification(instance)
        return Response(ReturnRequestSerializer(instance).data, status=status.HTTP_200_OK)


class GiftCardRedemptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = GiftCardRedemption
        fields = ("order_number", "amount", "created_at")


class GiftCardSerializer(serializers.ModelSerializer):
    redemptions = GiftCardRedemptionSerializer(many=True, read_only=True)

    class Meta:
        model = GiftCard
        fields = (
            "id",
            "code",
            "initial_amount",
            "balance",
            "recipient_name",
            "recipient_email",
            "sender_name",
            "message",
            "active",
            "created_at",
            "redemptions",
        )
        read_only_fields = ("id", "balance", "created_at", "redemptions")


class GiftCardViewSet(viewsets.ModelViewSet):
    serializer_class = GiftCardSerializer
    queryset = GiftCard.objects.prefetch_related("redemptions").all()

    def get_permissions(self):
        if self.action == "lookup":
            return [permissions.AllowAny()]
        if self.action in ("create", "redeem"):
            return [permissions.IsAuthenticated()]
        return [IsAdminRole()]

    def create(self, request, *args, **kwargs):
        data = request.data
        try:
            amount = Decimal(str(data.get("amount", data.get("initial_amount", "0")))).quantize(Decimal("0.01"))
        except (TypeError, ValueError, InvalidOperation):
            return Response({"detail": "Invalid gift card amount."}, status=status.HTTP_400_BAD_REQUEST)

        if amount < Decimal("10.00") or amount > Decimal("1000.00"):
            return Response({"detail": "Amount must be between $10 and $1000."}, status=status.HTTP_400_BAD_REQUEST)

        recipient_name = str(data.get("recipient_name", "")).strip()[:120]
        recipient_email = str(data.get("recipient_email", "")).strip().lower()
        if not recipient_name or not EMAIL_RE.match(recipient_email):
            return Response({"detail": "Valid recipient name and email are required."}, status=status.HTTP_400_BAD_REQUEST)

        code = _generate_gift_card_code()
        card = GiftCard.objects.create(
            code=code,
            initial_amount=amount,
            balance=amount,
            recipient_name=recipient_name,
            recipient_email=recipient_email,
            sender_name=str(data.get("sender_name", "A Friend")).strip()[:120] or "A Friend",
            message=str(data.get("message", "")).strip()[:220],
            active=True,
            created_by=request.user,
        )
        send_gift_card_notification(card)
        return Response(GiftCardSerializer(card).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"], url_path="lookup")
    def lookup(self, request):
        code = _normalize_code(request.data.get("code", ""))
        if not code:
            return Response({"detail": "Gift card code is required."}, status=status.HTTP_400_BAD_REQUEST)
        card = GiftCard.objects.filter(code=code).first()
        if not card:
            return Response({"detail": "Gift card not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(
            {
                "code": card.code,
                "initial_amount": str(card.initial_amount),
                "balance": str(card.balance),
                "active": card.active,
            }
        )

    @action(detail=False, methods=["post"], url_path="redeem")
    def redeem(self, request):
        code = _normalize_code(request.data.get("code", ""))
        order_number = str(request.data.get("order_number", "")).strip()[:32]
        try:
            requested = Decimal(str(request.data.get("amount", "0"))).quantize(Decimal("0.01"))
        except (TypeError, ValueError, InvalidOperation):
            return Response({"detail": "Invalid redemption amount."}, status=status.HTTP_400_BAD_REQUEST)

        if not code or not order_number or requested <= Decimal("0.00"):
            return Response({"detail": "Provide code, order_number, and positive amount."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            card = GiftCard.objects.select_for_update().filter(code=code).first()
            if not card:
                return Response({"detail": "Gift card not found."}, status=status.HTTP_404_NOT_FOUND)
            if not card.active or card.balance <= Decimal("0.00"):
                return Response({"detail": "Gift card cannot be redeemed."}, status=status.HTTP_400_BAD_REQUEST)
            applied = min(card.balance, requested)
            card.balance = (card.balance - applied).quantize(Decimal("0.01"))
            card.save(update_fields=["balance"])
            GiftCardRedemption.objects.create(
                gift_card=card,
                order_number=order_number,
                amount=applied,
            )

        return Response(
            {
                "code": card.code,
                "applied_amount": str(applied),
                "remaining_balance": str(card.balance),
            }
        )

    @action(detail=True, methods=["post"], url_path="toggle")
    def toggle(self, request, pk=None):
        card = self.get_object()
        card.active = not card.active
        card.save(update_fields=["active"])
        return Response(GiftCardSerializer(card).data, status=status.HTTP_200_OK)


def _bulk_discount_percent(quantity: int) -> int:
    if quantity >= 100:
        return 25
    if quantity >= 50:
        return 20
    if quantity >= 25:
        return 15
    if quantity >= 10:
        return 10
    return 0


def _generate_bulk_ref() -> str:
    import secrets
    return f"BLK-{secrets.token_hex(3).upper()}"


class BulkOrderInquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = BulkOrderInquiry
        fields = (
            "id",
            "reference_code",
            "organization_name",
            "contact_name",
            "contact_email",
            "contact_phone",
            "city",
            "product_category",
            "quantity",
            "unit_price_estimate",
            "discount_percent",
            "estimated_total",
            "quoted_total",
            "size_breakdown",
            "customization_notes",
            "target_date",
            "status",
            "admin_notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "reference_code",
            "discount_percent",
            "estimated_total",
            "created_at",
            "updated_at",
        )


class BulkOrderInquiryViewSet(viewsets.ModelViewSet):
    serializer_class = BulkOrderInquirySerializer
    queryset = BulkOrderInquiry.objects.all()

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def create(self, request, *args, **kwargs):
        data = request.data
        organization_name = str(data.get("organization_name", "")).strip()[:160]
        contact_name = str(data.get("contact_name", "")).strip()[:120]
        contact_email = str(data.get("contact_email", "")).strip().lower()
        if len(organization_name) < 2 or len(contact_name) < 2:
            return Response(
                {"detail": "Organization name and contact name are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not EMAIL_RE.match(contact_email):
            return Response(
                {"detail": "A valid contact email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            quantity = int(data.get("quantity", 0))
            unit_price = Decimal(str(data.get("unit_price_estimate", "0"))).quantize(
                Decimal("0.01")
            )
        except (TypeError, ValueError, InvalidOperation):
            return Response(
                {"detail": "Invalid quantity or unit price estimate."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if quantity < 10 or quantity > 10000:
            return Response(
                {"detail": "Wholesale orders require at least 10 items (max 10,000)."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if unit_price <= Decimal("0.00") or unit_price > Decimal("5000.00"):
            return Response(
                {"detail": "Unit price estimate must be between $0.01 and $5,000."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Server-authoritative tier discount calculation
        discount_pct = _bulk_discount_percent(quantity)
        subtotal = unit_price * Decimal(quantity)
        multiplier = Decimal(100 - discount_pct) / Decimal(100)
        estimated_total = (subtotal * multiplier).quantize(Decimal("0.01"))

        inquiry = BulkOrderInquiry.objects.create(
            reference_code=_generate_bulk_ref(),
            organization_name=organization_name,
            contact_name=contact_name,
            contact_email=contact_email,
            contact_phone=str(data.get("contact_phone", "")).strip()[:40],
            city=str(data.get("city", "Addis Ababa")).strip()[:100] or "Addis Ababa",
            product_category=str(data.get("product_category", "Team Apparel")).strip()[:80]
            or "Team Apparel",
            quantity=quantity,
            unit_price_estimate=unit_price,
            discount_percent=discount_pct,
            estimated_total=estimated_total,
            size_breakdown=str(data.get("size_breakdown", "")).strip()[:300],
            customization_notes=str(data.get("customization_notes", "")).strip()[:1500],
            target_date=str(data.get("target_date", "")).strip()[:40],
            status="new",
        )
        return Response(
            BulkOrderInquirySerializer(inquiry).data, status=status.HTTP_201_CREATED
        )

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        changed_fields = ["updated_at"]

        if "status" in request.data:
            next_status = str(request.data.get("status", "")).strip().lower()
            valid = {choice[0] for choice in BulkOrderInquiry.STATUS_CHOICES}
            if next_status not in valid:
                return Response(
                    {"detail": "Invalid bulk inquiry status."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            instance.status = next_status
            changed_fields.append("status")

        if "admin_notes" in request.data:
            instance.admin_notes = str(request.data.get("admin_notes", "")).strip()[:1500]
            changed_fields.append("admin_notes")

        if "quoted_total" in request.data:
            raw = request.data.get("quoted_total")
            if raw in (None, ""):
                instance.quoted_total = None
            else:
                try:
                    val = Decimal(str(raw)).quantize(Decimal("0.01"))
                    if val < Decimal("0.00"):
                        raise InvalidOperation()
                    instance.quoted_total = val
                except (TypeError, ValueError, InvalidOperation):
                    return Response(
                        {"detail": "Invalid quoted total amount."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            changed_fields.append("quoted_total")

        if len(changed_fields) > 1:
            instance.save(update_fields=changed_fields)
        return Response(
            BulkOrderInquirySerializer(instance).data, status=status.HTTP_200_OK
        )

