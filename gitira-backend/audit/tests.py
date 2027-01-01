from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import AuditLog

User = get_user_model()


class AuditLogApiTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="auditadmin", email="admin@test.com", password="Str0ng-Passw0rd!x"
        )
        self.admin.groups.add(Group.objects.get_or_create(name="Admin")[0])
        self.plain_user = User.objects.create_user(
            username="audituser", email="user@test.com", password="Str0ng-Passw0rd!x"
        )
        self.old_log = AuditLog.objects.create(
            actor=self.admin, action="old_action", target_type="opportunity", target_id="1",
            method="POST", path="/api/v1/opportunities/",
        )
        self.new_log = AuditLog.objects.create(
            actor=self.admin, action="new_action", target_type="opportunity", target_id="2",
            method="PATCH", path="/api/v1/opportunities/2/",
        )
        old_time = timezone.now() - timedelta(days=10)
        AuditLog.objects.filter(pk=self.old_log.pk).update(created_at=old_time)
        self.old_log.refresh_from_db()
        self.client.force_authenticate(self.admin)

    def test_list_filters_by_action_and_dates(self):
        url = reverse("audit-log-list")
        response = self.client.get(url, {"action": "new_action"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([row["id"] for row in response.data["results"]], [self.new_log.pk])

        since = (timezone.now() - timedelta(days=1)).isoformat()
        response = self.client.get(url, {"created_at__gte": since})
        self.assertEqual([row["id"] for row in response.data["results"]], [self.new_log.pk])

        until = (timezone.now() - timedelta(days=5)).isoformat()
        response = self.client.get(url, {"created_at__lte": until})
        self.assertEqual([row["id"] for row in response.data["results"]], [self.old_log.pk])

    def test_invalid_datetime_is_rejected(self):
        response = self.client.get(reverse("audit-log-list"), {"created_at__gte": "not-a-date"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_export_json(self):
        response = self.client.get(reverse("audit-log-export"), {"export_format": "json"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("attachment", response["Content-Disposition"])
        self.assertEqual([row["action"] for row in response.data], ["new_action", "old_action"])

        response = self.client.get(
            reverse("audit-log-export"), {"export_format": "json", "action": "old_action"}
        )
        self.assertEqual([row["action"] for row in response.data], ["old_action"])

    def test_export_csv(self):
        response = self.client.get(reverse("audit-log-export"), {"export_format": "csv"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response["Content-Type"].startswith("text/csv"))
        body = b"".join(response.streaming_content).decode("utf-8")
        lines = [line for line in body.splitlines() if line]
        self.assertEqual(lines[0], "id,actor,action,target_type,target_id,method,path,created_at")
        self.assertIn("new_action", body)
        self.assertIn("old_action", body)

    def test_export_csv_respects_date_filter(self):
        since = (timezone.now() - timedelta(days=1)).isoformat()
        response = self.client.get(
            reverse("audit-log-export"), {"export_format": "csv", "created_at__gte": since}
        )
        body = b"".join(response.streaming_content).decode("utf-8")
        self.assertIn("new_action", body)
        self.assertNotIn("old_action", body)

    def test_export_rejects_unknown_format(self):
        response = self.client.get(reverse("audit-log-export"), {"export_format": "xml"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_plain_user_cannot_list_or_export(self):
        self.client.force_authenticate(self.plain_user)
        self.assertEqual(
            self.client.get(reverse("audit-log-list")).status_code, status.HTTP_403_FORBIDDEN
        )
        self.assertEqual(
            self.client.get(reverse("audit-log-export")).status_code, status.HTTP_403_FORBIDDEN
        )

    def test_anonymous_cannot_list_or_export(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(
            self.client.get(reverse("audit-log-list")).status_code, status.HTTP_401_UNAUTHORIZED
        )
        self.assertEqual(
            self.client.get(reverse("audit-log-export")).status_code, status.HTTP_401_UNAUTHORIZED
        )
