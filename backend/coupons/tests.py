from datetime import timedelta
from decimal import Decimal
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Coupon


class CouponsAPITests(APITestCase):
    def setUp(self):
        Coupon.objects.create(
            code="SPORTIFY10",
            discount_type="percent",
            value=Decimal("10.00"),
            min_subtotal=Decimal("50.00"),
            active=True,
        )
        Coupon.objects.create(
            code="FREESHIP",
            discount_type="shipping",
            value=Decimal("0.00"),
            min_subtotal=Decimal("0.00"),
            active=True,
        )
        Coupon.objects.create(
            code="EXPIRED20",
            discount_type="percent",
            value=Decimal("20.00"),
            min_subtotal=Decimal("0.00"),
            active=True,
            expires_at=timezone.now() - timedelta(days=1),
        )

    def test_valid_percent_and_shipping_coupons(self):
        percent_res = self.client.post(
            "/api/coupons/validate/",
            {"code": "sportify10", "subtotal": "100.00"},
            format="json",
        )
        self.assertEqual(percent_res.status_code, status.HTTP_200_OK)
        self.assertTrue(percent_res.data["valid"])
        self.assertEqual(percent_res.data["code"], "SPORTIFY10")
        self.assertEqual(percent_res.data["discount_type"], "percent")

        ship_res = self.client.post(
            "/api/coupons/validate/",
            {"code": "FREESHIP", "subtotal": "25.00"},
            format="json",
        )
        self.assertEqual(ship_res.status_code, status.HTTP_200_OK)
        self.assertTrue(ship_res.data["valid"])
        self.assertEqual(ship_res.data["discount_type"], "shipping")

    def test_below_min_subtotal_returns_400(self):
        res = self.client.post(
            "/api/coupons/validate/",
            {"code": "SPORTIFY10", "subtotal": "30.00"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res.data["valid"])

    def test_expired_coupon_returns_400(self):
        res = self.client.post(
            "/api/coupons/validate/",
            {"code": "EXPIRED20", "subtotal": "150.00"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res.data["valid"])

    def test_unknown_coupon_returns_404(self):
        res = self.client.post(
            "/api/coupons/validate/",
            {"code": "DOESNOTEXIST", "subtotal": "100.00"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(res.data["valid"])

    def test_invalid_subtotal_returns_400(self):
        res = self.client.post(
            "/api/coupons/validate/",
            {"code": "SPORTIFY10", "subtotal": "not-a-number"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res.data["valid"])

    def test_coupon_crud_requires_admin(self):
        list_res = self.client.get("/api/coupons/")
        self.assertEqual(list_res.status_code, status.HTTP_401_UNAUTHORIZED)
        create_res = self.client.post(
            "/api/coupons/",
            {"code": "VIP30", "discount_type": "percent", "value": "30.00", "min_subtotal": "50.00"},
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_401_UNAUTHORIZED)

