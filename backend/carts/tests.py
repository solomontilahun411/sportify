from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from categories.models import Category
from products.models import Product, ProductVariant
from .models import CartItem

User = get_user_model()


class CartsAPITests(APITestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            email="cart_a@example.com",
            username="cart_a",
            password="StrongPassword123!",
        )
        self.user_b = User.objects.create_user(
            email="cart_b@example.com",
            username="cart_b",
            password="StrongPassword123!",
        )
        category = Category.objects.create(name="Running Shoes", slug="running-shoes")
        product = Product.objects.create(
            sku="SP-CART-01",
            slug="stride-test-shoe",
            name="Stride Test Shoe",
            description="Daily trainer.",
            category=category,
            price=Decimal("110.00"),
        )
        self.variant = ProductVariant.objects.create(
            product=product,
            size="US 9",
            color_name="Black",
            color_hex="#111111",
            stock=15,
        )

    def test_unauthenticated_cart_requests_rejected(self):
        self.assertEqual(self.client.get("/api/carts/").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(
            self.client.post(
                "/api/carts/add_item/",
                {"variant": self.variant.id, "quantity": 1},
                format="json",
            ).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_add_item_creates_cart_and_increments_duplicate_variant(self):
        self.client.force_authenticate(user=self.user_a)
        res1 = self.client.post(
            "/api/carts/add_item/",
            {"variant": self.variant.id, "quantity": 1},
            format="json",
        )
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(res1.data["items"]), 1)
        self.assertEqual(res1.data["items"][0]["quantity"], 1)

        res2 = self.client.post(
            "/api/carts/add_item/",
            {"variant": self.variant.id, "quantity": 2},
            format="json",
        )
        self.assertEqual(res2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(res2.data["items"]), 1)
        self.assertEqual(res2.data["items"][0]["quantity"], 3)

    def test_remove_item_deletes_only_own_cart_item(self):
        self.client.force_authenticate(user=self.user_a)
        add_res = self.client.post(
            "/api/carts/add_item/",
            {"variant": self.variant.id, "quantity": 1},
            format="json",
        )
        item_id = add_res.data["items"][0]["id"]

        # Another user cannot delete user_a's cart item
        self.client.force_authenticate(user=self.user_b)
        self.client.delete(f"/api/carts/items/{item_id}/")
        self.assertTrue(CartItem.objects.filter(id=item_id).exists())

        # Owner removes their own item
        self.client.force_authenticate(user=self.user_a)
        del_res = self.client.delete(f"/api/carts/items/{item_id}/")
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(del_res.data["items"]), 0)
        self.assertFalse(CartItem.objects.filter(id=item_id).exists())
