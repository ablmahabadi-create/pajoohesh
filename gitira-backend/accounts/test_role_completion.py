from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import RoleMetadata


class RoleCompletionTests(APITestCase):
    def setUp(self):
        users = get_user_model()
        self.root = users.objects.create_superuser(username="completion-root", password="test-only-password")
        self.subject = users.objects.create_user(username="sample-member", first_name="آزمایش")
        self.other = users.objects.create_user(username="other-sample")
        self.role = Group.objects.create(name="Completion role")
        RoleMetadata.objects.create(group=self.role)
        self.client.force_authenticate(self.root)

    def test_metadata_is_server_controlled_and_historical_fields_are_unknown(self):
        detail = reverse("admin-role-detail", args=[self.role.pk])
        self.assertIsNone(self.client.get(detail).data["created_at"])
        created = self.client.post(reverse("admin-role-list"), {"name": "New role", "description": "A role"}, format="json")
        role_id = created.data["id"]
        new_detail = reverse("admin-role-detail", args=[role_id])
        data = self.client.get(new_detail).data
        self.assertEqual(data["description"], "A role")
        self.assertEqual(data["created_by_id"], self.root.pk)
        self.assertIsNotNone(data["created_at"])
        self.assertEqual(self.client.patch(new_detail, {"version": 1, "description": "Updated"}, format="json").status_code, 200)
        self.assertEqual(self.client.get(new_detail).data["description"], "Updated")
        self.assertEqual(self.client.patch(new_detail, {"version": 2, "created_by_id": self.subject.pk}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(new_detail, {"version": 2, "description": "x" * 2001}, format="json").status_code, 400)

    def test_search_and_eligible_users_do_not_include_protected_or_members(self):
        self.subject.groups.add(self.role)
        inactive = get_user_model().objects.create_user(username="inactive-sample", is_active=False)
        staff = get_user_model().objects.create_user(username="staff-sample", is_staff=True)
        members_url = reverse("admin-role-members-search", args=[self.role.pk])
        response = self.client.post(members_url, {"search": "آزمایش"}, format="json")
        self.assertEqual([item["id"] for item in response.data["results"]], [self.subject.pk])
        self.assertNotIn("email", response.data["results"][0])
        self.assertEqual(self.client.post(members_url, {"search": "x" * 101}, format="json").status_code, 400)
        eligible = reverse("admin-role-eligible-members", args=[self.role.pk])
        response = self.client.post(eligible, {"search": "sample"}, format="json")
        identifiers = [item["id"] for item in response.data["results"]]
        self.assertEqual(identifiers, [self.other.pk])
        self.assertNotIn(inactive.pk, identifiers)
        self.assertNotIn(staff.pk, identifiers)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.post(eligible, {}, format="json").status_code, 403)

    def test_membership_requires_version_and_rechecks_target(self):
        url = reverse("admin-role-membership", args=[self.role.pk])
        data = {"user_id": self.subject.pk, "operation": "assign"}
        self.assertEqual(self.client.post(url, data, format="json").status_code, 400)
        data["version"] = "1"
        self.assertEqual(self.client.post(url, data, format="json").status_code, 400)
        data["version"] = 2
        self.assertEqual(self.client.post(url, data, format="json").status_code, 409)
        self.subject.is_active = False
        self.subject.save(update_fields=["is_active"])
        data["version"] = 1
        self.assertEqual(self.client.post(url, data, format="json").status_code, 400)
        self.subject.is_active = True
        self.subject.save(update_fields=["is_active"])
        self.assertEqual(self.client.post(url, data, format="json").status_code, 200)
        data["version"] = 2
        self.assertEqual(self.client.post(url, data, format="json").status_code, 400)

    def test_capabilities_and_delegation_boundaries(self):
        self.client.force_authenticate(self.root)
        url = reverse("admin-role-capabilities", args=[self.role.pk])
        response = self.client.get(url)
        self.assertTrue(response.data["can_edit"])
        self.assertTrue(response.data["can_delete"])
        self.subject.groups.add(self.role)
        self.assertFalse(self.client.get(url).data["can_delete"])
        protected = Group.objects.get(name="Admin")
        response = self.client.get(reverse("admin-role-capabilities", args=[protected.pk]))
        self.assertTrue(response.data["is_protected"])
        self.assertFalse(response.data["can_edit"])

    def test_health_checks_database_and_failure_status(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get("/health/").status_code, 200)
        with patch("django.db.connection.cursor", side_effect=RuntimeError("unavailable")):
            self.assertEqual(self.client.get("/health/").status_code, 503)
