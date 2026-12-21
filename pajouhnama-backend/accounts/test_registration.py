from django.test import TestCase
from rest_framework.test import APIClient


class RegistrationTests(TestCase):
    def test_weak_password_returns_validation_error(self):
        response = APIClient().post("/api/v1/auth/register/", {"username": "example", "email": "person@example.org", "password": "1234567890"})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["error"]["code"], "VALIDATION_ERROR")
