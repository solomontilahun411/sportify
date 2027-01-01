from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import UserProfile
from carts.models import Cart, CartItem
from categories.models import Category
from products.models import Product, ProductVariant
from .models import Order

User = get_user_model()


class OrdersAPITests(APITestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            email="buyer_a@example.com",
            username="buyer_a",
            first_name="Alex",
            last_name="Mercer",
            password="StrongPassword123!",
            role="customer",
        )
        self.user_b = User.objects.create_user(
            email="buyer_b@example.com",
            username="buyer_b",
            password="StrongPassword123!",
            role="customer",
        )
        self.admin = User.objects.create_user(
            email="ops_admin@example.com",
            username="ops_admin",
            password="StrongPassword123!",
            role="admin",
        )

        category = Category.objects.create(name="Footwear", slug="footwear")
        product = Product.objects.create(
            sku="SP-ORD-01",
            slug="apex-order-shoe",
            name="Apex Order Shoe",
            description="Suede sneaker.",
            category=category,
            price=Decimal("120.00"),
        )
        self.variant = ProductVariant.objects.create(
            product=product,
            size="US 10",
            color_name="Taupe",
            color_hex="#8B7968",
            stock=10,
        )

        self.cart_a = Cart.objects.create(user=self.user_a)
        CartItem.objects.create(cart=self.cart_a, variant=self.variant, quantity=2)

    def test_create_order_from_cart_is_atomic_and_clears_cart(self):
        self.client.force_authenticate(user=self.user_a)
        res = self.client.post(
            "/api/orders/",
            {
                "shipping_address": {
                    "full_name": "Alex Mercer",
                    "street": "742 Evergreen Terrace",
                    "city": "Portland",
                    "postal_code": "97205",
                    "country": "United States",
                },
                "delivery_method": "standard",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(res.data["subtotal"]), Decimal("240.00"))
        self.assertEqual(Decimal(res.data["shipping_cost"]), Decimal("0.00"))
        self.assertEqual(Decimal(res.data["total"]), Decimal("240.00"))
        self.assertEqual(len(res.data["items"]), 1)
        self.assertEqual(res.data["items"][0]["quantity"], 2)
        self.assertEqual(self.cart_a.items.count(), 0)

    def test_order_visibility_is_isolated_per_user(self):
        order_a = Order.objects.create(
            order_number="SP-TESTA001",
            user=self.user_a,
            customer_email=self.user_a.email,
            customer_name="Alex Mercer",
            shipping_address={"city": "Portland"},
            subtotal=Decimal("120.00"),
            total=Decimal("120.00"),
        )
        Order.objects.create(
            order_number="SP-TESTB001",
            user=self.user_b,
            customer_email=self.user_b.email,
            customer_name="Other Buyer",
            shipping_address={"city": "Boston"},
            subtotal=Decimal("90.00"),
            total=Decimal("102.00"),
        )

        self.client.force_authenticate(user=self.user_a)
        list_res = self.client.get("/api/orders/")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data["count"], 1)
        self.assertEqual(list_res.data["results"][0]["order_number"], order_a.order_number)

        self.client.force_authenticate(user=self.admin)
        admin_list = self.client.get("/api/orders/")
        self.assertEqual(admin_list.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_list.data["count"], 2)

    def test_only_admin_can_patch_order_status(self):
        order = Order.objects.create(
            order_number="SP-TESTA002",
            user=self.user_a,
            customer_email=self.user_a.email,
            customer_name="Alex Mercer",
            shipping_address={"city": "Portland"},
            subtotal=Decimal("120.00"),
            total=Decimal("120.00"),
        )

        self.client.force_authenticate(user=self.user_a)
        denied = self.client.patch(
            f"/api/orders/{order.id}/",
            {"status": "shipped"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        allowed = self.client.patch(
            f"/api/orders/{order.id}/",
            {"status": "shipped"},
            format="json",
        )
        self.assertEqual(allowed.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.assertEqual(order.status, "shipped")

    def test_return_request_lifecycle_and_permissions(self):
        order = Order.objects.create(
            order_number="SP-RET001",
            user=self.user_a,
            customer_email=self.user_a.email,
            customer_name="Alex Mercer",
            shipping_address={"city": "Addis Ababa"},
            status="delivered",
            subtotal=Decimal("120.00"),
            total=Decimal("120.00"),
        )
        self.client.force_authenticate(user=self.user_a)
        created = self.client.post(
            "/api/orders/returns/",
            {
                "order_number": order.order_number,
                "product_id": "p-1",
                "product_name": "Apex Order Shoe",
                "original_size": "US 10",
                "exchange_size": "US 11",
                "request_type": "exchange",
                "reason": "Wrong size / fit issue",
                "unit_price": "120.00",
                "quantity": 1,
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        rma_id = created.data["id"]

        denied = self.client.patch(
            f"/api/orders/returns/{rma_id}/",
            {"status": "Approved"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        approved = self.client.patch(
            f"/api/orders/returns/{rma_id}/",
            {"status": "Approved"},
            format="json",
        )
        self.assertEqual(approved.status_code, status.HTTP_200_OK)
        self.assertEqual(approved.data["status"], "Approved")

    def test_gift_card_issue_lookup_and_atomic_redeem(self):
        self.client.force_authenticate(user=self.user_a)
        issued = self.client.post(
            "/api/orders/gift-cards/",
            {
                "amount": "100.00",
                "recipient_name": "Hanna",
                "recipient_email": "hanna@example.com",
                "sender_name": "Alex",
            },
            format="json",
        )
        self.assertEqual(issued.status_code, status.HTTP_201_CREATED)
        code = issued.data["code"]

        self.client.force_authenticate(user=None)
        lookup = self.client.post("/api/orders/gift-cards/lookup/", {"code": code}, format="json")
        self.assertEqual(lookup.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(lookup.data["balance"]), Decimal("100.00"))
        self.assertNotIn("recipient_email", lookup.data)

        self.client.force_authenticate(user=self.user_b)
        redeemed = self.client.post(
            "/api/orders/gift-cards/redeem/",
            {"code": code, "order_number": "SP-GC001", "amount": "40.00"},
            format="json",
        )
        self.assertEqual(redeemed.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(redeemed.data["remaining_balance"]), Decimal("60.00"))

    def test_stock_alert_public_subscribe_and_admin_list(self):
        res = self.client.post(
            "/api/inventory/stock-alerts/",
            {
                "product_id": "p-out",
                "product_name": "Velocity Carbon Pro",
                "product_sku": "SP-VCP-01",
                "size": "US 9",
                "email": "runner@example.com",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        dup = self.client.post(
            "/api/inventory/stock-alerts/",
            {
                "product_id": "p-out",
                "product_name": "Velocity Carbon Pro",
                "product_sku": "SP-VCP-01",
                "size": "US 9",
                "email": "runner@example.com",
            },
            format="json",
        )
        self.assertEqual(dup.status_code, status.HTTP_409_CONFLICT)

        denied = self.client.get("/api/inventory/stock-alerts/")
        self.assertEqual(denied.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.admin)
        allowed = self.client.get("/api/inventory/stock-alerts/")
        self.assertEqual(allowed.status_code, status.HTTP_200_OK)
        self.assertEqual(allowed.data["count"], 1)

    def test_chapa_webhook_rejects_missing_secret(self):
        res = self.client.post(
            "/api/payments/webhook/chapa/",
            {"tx_ref": "SPT-TEST", "status": "success"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_product_questions_public_masking_and_admin_answer(self):
        created = self.client.post(
            "/api/products/questions/",
            {
                "product_id": "apex-retro-low",
                "author_name": "Dawit",
                "author_email": "dawit@example.com",
                "question": "Does this shoe run true to size for wide feet?",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("author_email", created.data)
        qid = created.data["id"]

        self.client.force_authenticate(user=self.user_a)
        denied = self.client.patch(
            f"/api/products/questions/{qid}/",
            {"answer": "Yes it does"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        answered = self.client.patch(
            f"/api/products/questions/{qid}/",
            {"answer": "Runs true to size; go half a size up for extra width."},
            format="json",
        )
        self.assertEqual(answered.status_code, status.HTTP_200_OK)
        self.assertIn("true to size", answered.data["answer"])

    def test_manual_payment_reference_stays_pending_and_validates(self):
        order = Order.objects.create(
            order_number="SP-REF001",
            user=self.user_a,
            customer_email=self.user_a.email,
            customer_name="Alex Mercer",
            shipping_address={"city": "Addis Ababa"},
            status="pending_payment",
            subtotal=Decimal("100.00"),
            total=Decimal("100.00"),
        )
        self.client.force_authenticate(user=self.user_a)
        bad = self.client.post(
            "/api/payments/manual-reference/",
            {"order_number": order.order_number, "provider": "cbe_birr", "reference": "12!"},
            format="json",
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        saved = self.client.post(
            "/api/payments/manual-reference/",
            {
                "order_number": order.order_number,
                "provider": "cbe_birr",
                "reference": "FT260123ABC99",
            },
            format="json",
        )
        self.assertEqual(saved.status_code, status.HTTP_200_OK)
        self.assertEqual(saved.data["payment_status"], "pending")

        paypal = self.client.post(
            "/api/payments/paypal/initialize/",
            {"order_number": order.order_number},
            format="json",
        )
        self.assertEqual(paypal.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_password_reset_does_not_enumerate_emails(self):
        res_unknown = self.client.post(
            "/api/accounts/password-reset/",
            {"email": "nonexistent@example.com"},
            format="json",
        )
        res_known = self.client.post(
            "/api/accounts/password-reset/",
            {"email": self.user_a.email},
            format="json",
        )
        self.assertEqual(res_unknown.status_code, status.HTTP_200_OK)
        self.assertEqual(res_known.status_code, status.HTTP_200_OK)
        self.assertEqual(res_unknown.data["detail"], res_known.data["detail"])

    def test_support_inbox_public_submit_and_admin_only_list(self):
        created = self.client.post(
            "/api/accounts/support/",
            {
                "name": "Hanna",
                "email": "hanna@example.com",
                "topic": "Order Support",
                "message": "When will my order reach Bole?",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        msg_id = created.data["id"]

        denied = self.client.get("/api/accounts/support/")
        self.assertEqual(denied.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.admin)
        listed = self.client.get("/api/accounts/support/")
        self.assertEqual(listed.status_code, status.HTTP_200_OK)
        self.assertEqual(listed.data["count"], 1)

        replied = self.client.patch(
            f"/api/accounts/support/{msg_id}/",
            {"admin_reply": "It arrives today before 5 PM."},
            format="json",
        )
        self.assertEqual(replied.status_code, status.HTTP_200_OK)
        self.assertEqual(replied.data["status"], "resolved")

    def test_redeem_club_points_enforces_balance_and_cap(self):
        profile, _ = UserProfile.objects.get_or_create(
            user=self.user_a,
            defaults={"club_points": 500},
        )
        profile.club_points = 500
        profile.save(update_fields=["club_points"])

        self.client.force_authenticate(user=self.user_a)
        bad_step = self.client.post(
            "/api/accounts/redeem-points/",
            {"points": 150, "order_amount": "100.00"},
            format="json",
        )
        self.assertEqual(bad_step.status_code, status.HTTP_400_BAD_REQUEST)

        over_cap = self.client.post(
            "/api/accounts/redeem-points/",
            {"points": 400, "order_amount": "30.00"},
            format="json",
        )
        self.assertEqual(over_cap.status_code, status.HTTP_400_BAD_REQUEST)

        ok = self.client.post(
            "/api/accounts/redeem-points/",
            {"points": 200, "order_amount": "100.00"},
            format="json",
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        self.assertEqual(ok.data["remaining_points"], 300)
        self.assertEqual(Decimal(ok.data["discount_amount"]), Decimal("10.00"))

    def test_customer_cancel_pending_order_restocks_and_blocks_other_users(self):
        cart, _ = Cart.objects.get_or_create(user=self.user_a)
        CartItem.objects.update_or_create(
            cart=cart,
            variant=self.variant,
            defaults={"quantity": 2},
        )
        self.client.force_authenticate(user=self.user_a)
        created = self.client.post(
            "/api/orders/",
            {
                "shipping_address": {"fullName": "Alex", "city": "Addis Ababa", "country": "Ethiopia"},
                "delivery_method": "standard",
                "delivery_zone": "store_pickup_bole",
                "pickup_location": "SPORTIFY Flagship Store, Bole Medhanialem, Addis Ababa",
                "payment_method": "telebirr",
                "payment_reference": "TB12345678",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        order_id = created.data["id"]
        self.assertEqual(created.data["delivery_zone"], "store_pickup_bole")
        self.assertEqual(Decimal(created.data["shipping_cost"]), Decimal("0.00"))
        self.assertEqual(created.data["payment_reference"], "TB12345678")

        initial_stock = self.variant.stock
        self.client.force_authenticate(user=self.user_b)
        forbidden = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(forbidden.status_code, status.HTTP_404_NOT_FOUND)

        self.client.force_authenticate(user=self.user_a)
        cancelled = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(cancelled.status_code, status.HTTP_200_OK)
        self.assertEqual(cancelled.data["status"], "cancelled")
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock + 2)

        repeat = self.client.post(f"/api/orders/{order_id}/cancel/")
        self.assertEqual(repeat.status_code, status.HTTP_400_BAD_REQUEST)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, initial_stock + 2)

    def test_admin_verify_manual_payment_approve_and_reject(self):
        cart, _ = Cart.objects.get_or_create(user=self.user_a)
        CartItem.objects.update_or_create(
            cart=cart,
            variant=self.variant,
            defaults={"quantity": 1},
        )
        self.client.force_authenticate(user=self.user_a)
        created = self.client.post(
            "/api/orders/",
            {
                "shipping_address": {"fullName": "Alex", "city": "Adama", "country": "Ethiopia"},
                "delivery_method": "express",
                "delivery_zone": "regional_adama",
                "payment_method": "cbe_birr",
                "payment_reference": "FT99887766",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        order_id = created.data["id"]
        self.assertEqual(Decimal(created.data["shipping_cost"]), Decimal("6.00"))

        denied = self.client.post(
            f"/api/orders/{order_id}/verify-payment/",
            {"decision": "approve"},
            format="json",
        )
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        approved = self.client.post(
            f"/api/orders/{order_id}/verify-payment/",
            {"decision": "approve", "note": "Verified on CBE statement"},
            format="json",
        )
        self.assertEqual(approved.status_code, status.HTTP_200_OK)
        self.assertEqual(approved.data["payment_status"], "Verified")
        self.assertEqual(approved.data["status"], "processing")

        cart2, _ = Cart.objects.get_or_create(user=self.user_b)
        CartItem.objects.update_or_create(
            cart=cart2,
            variant=self.variant,
            defaults={"quantity": 1},
        )
        self.client.force_authenticate(user=self.user_b)
        created2 = self.client.post(
            "/api/orders/",
            {
                "shipping_address": {"fullName": "B", "city": "Hawassa", "country": "Ethiopia"},
                "delivery_method": "express",
                "delivery_zone": "regional_major",
                "payment_method": "telebirr",
                "payment_reference": "TB00001111",
            },
            format="json",
        )
        order2_id = created2.data["id"]
        stock_before_reject = self.variant.stock

        self.client.force_authenticate(user=self.admin)
        rejected = self.client.post(
            f"/api/orders/{order2_id}/verify-payment/",
            {"decision": "reject", "note": "Reference not found"},
            format="json",
        )
        self.assertEqual(rejected.status_code, status.HTTP_200_OK)
        self.assertEqual(rejected.data["payment_status"], "Rejected")
        self.assertEqual(rejected.data["status"], "cancelled")
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock, stock_before_reject + 1)

    def test_store_settings_public_read_and_admin_only_write(self):
        public_get = self.client.get("/api/accounts/settings/")
        self.assertEqual(public_get.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(str(public_get.data["usd_to_etb_rate"])), Decimal("128.00"))

        anon_patch = self.client.patch(
            "/api/accounts/settings/",
            {"usd_to_etb_rate": "140.00"},
            format="json",
        )
        self.assertEqual(anon_patch.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user_a)
        customer_patch = self.client.patch(
            "/api/accounts/settings/",
            {"usd_to_etb_rate": "140.00"},
            format="json",
        )
        self.assertEqual(customer_patch.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        invalid_rate = self.client.patch(
            "/api/accounts/settings/",
            {"usd_to_etb_rate": "99999"},
            format="json",
        )
        self.assertEqual(invalid_rate.status_code, status.HTTP_400_BAD_REQUEST)

        updated = self.client.patch(
            "/api/accounts/settings/",
            {
                "usd_to_etb_rate": "138.50",
                "telebirr_phone": "+251 911 555 888",
                "free_shipping_threshold_usd": "120.00",
            },
            format="json",
        )
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(str(updated.data["usd_to_etb_rate"])), Decimal("138.50"))
        self.assertEqual(updated.data["telebirr_phone"], "+251 911 555 888")

    def test_newsletter_public_subscribe_dedup_and_admin_only_list(self):
        first = self.client.post(
            "/api/accounts/newsletter/",
            {"email": "Selam@Example.com", "source": "footer"},
            format="json",
        )
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)

        dup = self.client.post(
            "/api/accounts/newsletter/",
            {"email": "selam@example.com", "source": "footer"},
            format="json",
        )
        self.assertEqual(dup.status_code, status.HTTP_200_OK)

        anon_list = self.client.get("/api/accounts/newsletter/")
        self.assertEqual(anon_list.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user_a)
        customer_list = self.client.get("/api/accounts/newsletter/")
        self.assertEqual(customer_list.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        admin_list = self.client.get("/api/accounts/newsletter/")
        self.assertEqual(admin_list.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_list.data["count"], 1)
        sub_id = admin_list.data["results"][0]["id"]
        self.assertEqual(admin_list.data["results"][0]["email"], "selam@example.com")

        toggled = self.client.patch(
            f"/api/accounts/newsletter/{sub_id}/",
            {"is_active": False},
            format="json",
        )
        self.assertEqual(toggled.status_code, status.HTTP_200_OK)
        self.assertFalse(toggled.data["is_active"])

    def test_bulk_order_inquiry_public_submit_and_admin_only_manage(self):
        too_small = self.client.post(
            "/api/orders/bulk-inquiries/",
            {
                "organization_name": "Bole Runners Club",
                "contact_name": "Dawit Bekele",
                "contact_email": "dawit@example.com",
                "quantity": 5,
                "unit_price_estimate": "50.00",
            },
            format="json",
        )
        self.assertEqual(too_small.status_code, status.HTTP_400_BAD_REQUEST)

        created = self.client.post(
            "/api/orders/bulk-inquiries/",
            {
                "organization_name": "Bole Runners Club",
                "contact_name": "Dawit Bekele",
                "contact_email": "dawit@example.com",
                "contact_phone": "+251 911 222 333",
                "city": "Addis Ababa",
                "product_category": "Running Gear",
                "quantity": 50,
                "unit_price_estimate": "60.00",
                "discount_percent": 99,
                "size_breakdown": "S: 10, M: 20, L: 15, XL: 5",
                "customization_notes": "Print club crest on chest",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.data["discount_percent"], 20)
        self.assertEqual(Decimal(str(created.data["estimated_total"])), Decimal("2400.00"))
        inquiry_id = created.data["id"]

        anon_list = self.client.get("/api/orders/bulk-inquiries/")
        self.assertEqual(anon_list.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.user_a)
        customer_list = self.client.get("/api/orders/bulk-inquiries/")
        self.assertEqual(customer_list.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        listed = self.client.get("/api/orders/bulk-inquiries/")
        self.assertEqual(listed.status_code, status.HTTP_200_OK)
        self.assertEqual(listed.data["count"], 1)

        quoted = self.client.patch(
            f"/api/orders/bulk-inquiries/{inquiry_id}/",
            {
                "status": "quoted",
                "quoted_total": "2350.00",
                "admin_notes": "Includes custom chest print.",
            },
            format="json",
        )
        self.assertEqual(quoted.status_code, status.HTTP_200_OK)
        self.assertEqual(quoted.data["status"], "quoted")
        self.assertEqual(Decimal(str(quoted.data["quoted_total"])), Decimal("2350.00"))




