from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import RoleAssignment
from opportunities.models import Opportunity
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

    def test_admin_gets_signups_roles_and_needs_review(self):
        old = User.objects.create_user(
            username="analytics-old", email="old@test.com", password="Str0ng-Passw0rd!x"
        )
        old.date_joined = timezone.now() - timedelta(days=40)
        old.save(update_fields=["date_joined"])
        recent = User.objects.create_user(
            username="analytics-recent", email="recent@test.com", password="Str0ng-Passw0rd!x"
        )
        role = Group.objects.get(name="Editor")
        RoleAssignment.objects.create(user=recent, role=role, scope=RoleAssignment.Scope.GLOBAL)
        Opportunity.objects.create(
            slug="needs-review",
            internal_id="needs-review",
            original_title="Needs review",
            opportunity_type="open_grant",
            publication_status="draft",
        )
        self.client.force_authenticate(self.admin)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        signups = response.data["signups"]
        self.assertEqual(len(signups["series"]), 30)
        self.assertEqual(signups["current"], sum(item["count"] for item in signups["series"]))
        self.assertGreater(signups["previous"], 0)
        self.assertIsNotNone(signups["change_percent"])
        roles = response.data["roles"]
        self.assertGreaterEqual(roles["groups"], 1)
        self.assertEqual(roles["total_assignments"], 1)
        self.assertIn({"name": "Editor", "count": 1}, roles["distribution"])
        review = response.data["needs_review"]
        self.assertEqual(review["count"], 1)
        self.assertEqual(review["items"][0]["title"], "Needs review")
        self.assertEqual(review["items"][0]["kind"], "opportunity")

    def test_plain_user_is_forbidden(self):
        self.client.force_authenticate(self.plain_user)
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_403_FORBIDDEN)

    def test_anonymous_is_unauthorized(self):
        self.assertEqual(self.client.get(self.url).status_code, status.HTTP_401_UNAUTHORIZED)
