from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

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
