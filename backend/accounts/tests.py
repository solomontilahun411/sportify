from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Address, UserProfile

User = get_user_model()


class AccountsAPITests(APITestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            email="athlete@example.com",
            username="athlete_a",
            first_name="Alex",
            last_name="Runner",
            password="StrongPassword123!",
        )
        UserProfile.objects.create(user=self.user_a, club_points=100)

        self.user_b = User.objects.create_user(
            email="other@example.com",
            username="athlete_b",
            password="StrongPassword123!",
        )
        UserProfile.objects.create(user=self.user_b, club_points=50)

    def test_register_creates_user_and_profile_with_welcome_points(self):
        payload = {
            "email": "newrunner@example.com",
            "username": "newrunner",
            "first_name": "Maya",
            "last_name": "Lin",
            "password": "SafePassword123!",
        }
        res = self.client.post("/api/accounts/register/", payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email="newrunner@example.com")
        self.assertTrue(user.check_password("SafePassword123!"))
        self.assertEqual(user.role, "customer")
        self.assertEqual(user.profile.club_points, 250)

    def test_jwt_login_returns_access_and_refresh_tokens(self):
        res = self.client.post(
            "/api/accounts/login/",
            {"email": "athlete@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_me_requires_authentication(self):
        res = self.client.get("/api/accounts/me/")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_and_updates_profile_without_role_escalation(self):
        self.client.force_authenticate(user=self.user_a)
        res = self.client.get("/api/accounts/me/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["email"], "athlete@example.com")
        self.assertEqual(res.data["profile"]["club_points"], 100)

        patch_res = self.client.patch(
            "/api/accounts/me/",
            {"first_name": "Jordan", "role": "admin"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.user_a.refresh_from_db()
        self.assertEqual(self.user_a.first_name, "Jordan")
        self.assertEqual(self.user_a.role, "customer")

    def test_address_crud_is_isolated_per_user(self):
        other_address = Address.objects.create(
            user=self.user_b,
            label="Work",
            full_name="Other User",
            street="99 Other St",
            city="Boston",
            postal_code="02116",
        )

        self.client.force_authenticate(user=self.user_a)
        create_res = self.client.post(
            "/api/accounts/addresses/",
            {
                "label": "Home",
                "full_name": "Alex Runner",
                "street": "10 Main St",
                "city": "Portland",
                "state": "OR",
                "postal_code": "97205",
                "country": "United States",
                "is_default": True,
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        addr_id = create_res.data["id"]

        list_res = self.client.get("/api/accounts/addresses/")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data["count"], 1)
        self.assertEqual(list_res.data["results"][0]["id"], addr_id)

        foreign_get = self.client.get(f"/api/accounts/addresses/{other_address.id}/")
        self.assertEqual(foreign_get.status_code, status.HTTP_404_NOT_FOUND)

        foreign_delete = self.client.delete(f"/api/accounts/addresses/{other_address.id}/")
        self.assertEqual(foreign_delete.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Address.objects.filter(id=other_address.id).exists())
