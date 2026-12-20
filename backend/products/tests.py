from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from categories.models import Category
from .models import Product, ProductVariant

User = get_user_model()


class ProductsAPITests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            email="customer@example.com",
            username="customer",
            password="StrongPassword123!",
            role="customer",
        )
        self.admin = User.objects.create_user(
            email="admin@example.com",
            username="admin_user",
            password="StrongPassword123!",
            role="admin",
        )

        self.cat_running = Category.objects.create(name="Running Shoes", slug="running-shoes")
        self.cat_court = Category.objects.create(name="Basketball Shoes", slug="basketball-shoes")

        self.runner = Product.objects.create(
            sku="SP-TST-01",
            slug="velocity-test-runner",
            name="Velocity Test Runner",
            subtitle="Carbon marathon shoe",
            description="Lightweight race-day shoe.",
            category=self.cat_running,
            sport="running",
            gender="men",
            price=Decimal("180.00"),
            is_new=True,
        )
        ProductVariant.objects.create(
            product=self.runner,
            size="US 10",
            color_name="Core Black",
            color_hex="#111111",
            stock=10,
        )

        self.court = Product.objects.create(
            sku="SP-TST-02",
            slug="surge-test-court",
            name="Surge Test Court",
            subtitle="Hardwood stability shoe",
            description="Explosive low-cut court trainer.",
            category=self.cat_court,
            sport="basketball",
            gender="women",
            price=Decimal("95.00"),
            is_trending=True,
        )
        ProductVariant.objects.create(
            product=self.court,
            size="US 8",
            color_name="Optic White",
            color_hex="#F5F5F5",
            stock=6,
        )

    def test_list_and_detail_are_public(self):
        list_res = self.client.get("/api/products/")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data["count"], 2)

        detail_res = self.client.get(f"/api/products/{self.runner.slug}/")
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(detail_res.data["name"], "Velocity Test Runner")

    def test_filters_and_search(self):
        by_gender = self.client.get("/api/products/?gender=men")
        self.assertEqual(by_gender.data["count"], 1)
        self.assertEqual(by_gender.data["results"][0]["slug"], self.runner.slug)

        by_sport = self.client.get("/api/products/?sport=basketball")
        self.assertEqual(by_sport.data["count"], 1)
        self.assertEqual(by_sport.data["results"][0]["slug"], self.court.slug)

        by_category = self.client.get("/api/products/?category=running-shoes")
        self.assertEqual(by_category.data["count"], 1)
        self.assertEqual(by_category.data["results"][0]["slug"], self.runner.slug)

        by_max_price = self.client.get("/api/products/?max_price=100")
        self.assertEqual(by_max_price.data["count"], 1)
        self.assertEqual(by_max_price.data["results"][0]["slug"], self.court.slug)

        by_size = self.client.get("/api/products/?size=US%2010")
        self.assertEqual(by_size.data["count"], 1)
        self.assertEqual(by_size.data["results"][0]["slug"], self.runner.slug)

        by_color = self.client.get("/api/products/?color=white")
        self.assertEqual(by_color.data["count"], 1)
        self.assertEqual(by_color.data["results"][0]["slug"], self.court.slug)

        by_search = self.client.get("/api/products/?search=marathon")
        self.assertEqual(by_search.data["count"], 1)
        self.assertEqual(by_search.data["results"][0]["slug"], self.runner.slug)

    def test_non_admin_cannot_create_or_delete_product(self):
        self.client.force_authenticate(user=self.customer)
        create_res = self.client.post(
            "/api/products/",
            {
                "sku": "SP-TST-99",
                "slug": "unauthorized-shoe",
                "name": "Unauthorized Shoe",
                "description": "Should fail.",
                "category": self.cat_running.id,
                "price": "120.00",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_403_FORBIDDEN)

        delete_res = self.client.delete(f"/api/products/{self.runner.slug}/")
        self.assertEqual(delete_res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Product.objects.filter(id=self.runner.id).exists())

    def test_admin_can_create_and_delete_product(self):
        self.client.force_authenticate(user=self.admin)
        create_res = self.client.post(
            "/api/products/",
            {
                "sku": "SP-TST-03",
                "slug": "apex-trail-pro",
                "name": "Apex Trail Pro",
                "description": "All-weather trail shoe.",
                "category": self.cat_running.id,
                "sport": "outdoor",
                "gender": "unisex",
                "price": "145.00",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Product.objects.filter(slug="apex-trail-pro").exists())

        delete_res = self.client.delete("/api/products/apex-trail-pro/")
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Product.objects.filter(slug="apex-trail-pro").exists())
