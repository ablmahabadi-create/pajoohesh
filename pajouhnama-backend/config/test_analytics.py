from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from audit.models import AuditLog

User = get_user_model()


class AdminAnalyticsTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="analyticsadmin", email="admin@test.com", password="Str0ng-Passw0rd!x"
        )
        self.admin.groups.add(Group.objects.get_or_create(name="Admin")[0])
        self.plain_user = User.objects.create_user(
            username="analyticsuser", email="user@test.com", password="Str0ng-Passw0rd!x"
        )
        AuditLog.objects.create(actor=self.admin, action="analytics_test")
        self.url = reverse("admin-dashboard-analytics")

    def test_admin_gets_real_counts(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        counts = response.data["counts"]
        self.assertEqual(counts["users"], User.objects.count())
        self.assertEqual(counts["users"], 2)
        self.assertEqual(counts["active_users"], 2)
        self.assertEqual(counts["audit_logs"], AuditLog.objects.count())
        self.assertIn("opportunities", counts)
        self.assertIn("conferences", counts)
        self.assertIn("research_needs", counts)
        self.assertIn("organizations", counts)
        self.assertEqual(response.data["users"]["total"], counts["users"])
        self.assertEqual(response.data["content"]["opportunities"], counts["opportunities"])
        self.assertEqual(response.data["audit"]["total"], counts["audit_logs"])

    def test_plain_user_is_forbidden(self):
        self.client.force_authenticate(self.plain_user)
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_403_FORBIDDEN)

    def test_anonymous_is_unauthorized(self):
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_401_UNAUTHORIZED)
