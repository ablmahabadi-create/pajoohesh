from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.models import Permission
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken
from unittest.mock import patch


class RoleReadTests(APITestCase):
    def setUp(self):
        user_model = get_user_model()
        self.admin = user_model.objects.create_user(username="role-admin")
        self.admin.groups.add(Group.objects.get(name="Admin"))
        self.user = user_model.objects.create_user(username="role-user")
        self.editor = Group.objects.get(name="Editor")
        self.user.groups.add(self.editor)

    def test_admin_can_list_and_read_real_roles(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("admin-role-list"), {"search": "Editor"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["member_count"], 1)
        response = self.client.get(reverse("admin-role-detail", args=[self.editor.pk]))
        self.assertEqual(response.data["effective_roles"], ["editor"])
        self.assertTrue(response.data["system"])

    def test_non_admin_cannot_read_roles(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin-role-detail", args=[self.editor.pk])).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin-role-members", args=[self.editor.pk])).status_code, 403)

    def test_members_are_paginated_and_do_not_expose_email(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("admin-role-members", args=[self.editor.pk]), {"page_size": 1})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], self.user.pk)
        self.assertNotIn("email", response.data["results"][0])

    def test_role_changes_are_not_available(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(reverse("admin-role-detail", args=[self.editor.pk]), {"name": "changed"}, format="json").status_code, 403)
        self.editor.refresh_from_db()
        self.assertEqual(self.editor.name, "Editor")


class RolePermissionIntegrationTests(APITestCase):
    def setUp(self):
        users = get_user_model()
        self.root = users.objects.create_superuser(username="role-root", password="Example-Only-Password-42")
        self.user = users.objects.create_user(username="role-subject")

    def authenticate_subject(self):
        self.client.force_authenticate(get_user_model().objects.get(pk=self.user.pk))

    def test_grant_revoke_and_rename_are_enforced_by_real_api(self):
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
        self.client.force_authenticate(self.root)
        response = self.client.post(reverse("admin-role-list"), {"name": "Example custom"}, format="json")
        self.assertEqual(response.status_code, 201)
        role_id = response.data["id"]
        permissions_url = reverse("admin-role-permissions", args=[role_id])
        response = self.client.put(permissions_url, {"version": 1, "permissions": ["gitira_list_roles"]}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.post(reverse("admin-role-membership", args=[role_id]), {"user_id": self.user.pk, "operation": "assign", "version": 2}, format="json").status_code, 200)
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 200)
        self.assertEqual(self.client.get(reverse("admin-role-effective")).data["permissions"], ["gitira_list_roles"])
        self.assertEqual(self.client.get(reverse("admin-role-detail", args=[role_id])).status_code, 403)
        self.client.force_authenticate(self.root)
        response = self.client.patch(reverse("admin-role-detail", args=[role_id]), {"name": "Renamed example", "version": 3}, format="json")
        self.assertEqual(response.status_code, 200)
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 200)
        self.client.force_authenticate(self.root)
        self.assertEqual(self.client.put(permissions_url, {"version": 2, "permissions": []}, format="json").status_code, 409)
        self.assertEqual(self.client.put(permissions_url, {"version": 4, "permissions": []}, format="json").status_code, 200)
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin-role-effective")).data["permissions"], [])

    def test_direct_permission_does_not_bypass_role_policy(self):
        self.user.user_permissions.add(Permission.objects.get(content_type__app_label="auth", codename="gitira_list_roles"))
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
        self.user.groups.add(Group.objects.get(name="Admin"))
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 200)
        self.user.is_active = False
        self.user.save(update_fields=["is_active"])
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)

    def test_protected_and_unauthorized_changes_are_rejected(self):
        self.client.force_authenticate(self.root)
        self.assertEqual(self.client.post(reverse("admin-role-list"), {"name": "admin"}, format="json").status_code, 400)
        protected = Group.objects.get(name="Admin")
        url = reverse("admin-role-permissions", args=[protected.pk])
        self.assertEqual(self.client.put(url, {"version": 1, "permissions": []}, format="json").status_code, 403)
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.post(reverse("admin-role-list"), {"name": "Forbidden"}, format="json").status_code, 403)

    def test_permission_catalog_and_transaction_rollback(self):
        self.client.force_authenticate(self.root)
        response = self.client.get(reverse("admin-role-permission-catalog"))
        self.assertEqual(response.status_code, 200)
        self.assertTrue({"gitira_list_roles", "gitira_view_role", "gitira_view_role_members"} <= {item["codename"] for item in response.data})
        role = self.client.post(reverse("admin-role-list"), {"name": "Rollback role"}, format="json").data
        url = reverse("admin-role-permissions", args=[role["id"]])
        self.assertEqual(self.client.put(url, {"version": 1, "permissions": ["delete_user"]}, format="json").status_code, 400)
        with patch("accounts.role_views.AuditLog.objects.create", side_effect=RuntimeError("audit failed")):
            with self.assertRaises(RuntimeError):
                self.client.put(url, {"version": 1, "permissions": ["gitira_list_roles"]}, format="json")
        group = Group.objects.get(pk=role["id"])
        self.assertFalse(group.permissions.exists())
        self.assertEqual(group.gitira_role_metadata.version, 1)

    def test_multiple_groups_and_membership_guards(self):
        self.client.force_authenticate(self.root)
        role = self.client.post(reverse("admin-role-list"), {"name": "One role"}, format="json").data
        other = self.client.post(reverse("admin-role-list"), {"name": "Other role"}, format="json").data
        url = reverse("admin-role-permissions", args=[role["id"]])
        other_url = reverse("admin-role-permissions", args=[other["id"]])
        self.assertEqual(self.client.put(url, {"version": 1, "permissions": ["gitira_list_roles"]}, format="json").status_code, 200)
        self.assertEqual(self.client.put(other_url, {"version": 1, "permissions": ["gitira_view_role"]}, format="json").status_code, 200)
        for role_id in (role["id"], other["id"]):
            self.assertEqual(self.client.post(reverse("admin-role-membership", args=[role_id]), {"user_id": self.user.pk, "operation": "assign", "version": 2}, format="json").status_code, 200)
        self.assertEqual(self.client.post(reverse("admin-role-membership", args=[role["id"]]), {"user_id": self.root.pk, "operation": "assign", "version": 3}, format="json").status_code, 403)
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 200)
        self.assertEqual(self.client.get(reverse("admin-role-detail", args=[role["id"]])).status_code, 200)
        self.client.force_authenticate(self.root)
        self.assertEqual(self.client.put(url, {"version": 3, "permissions": []}, format="json").status_code, 200)
        self.authenticate_subject()
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin-role-detail", args=[role["id"]])).status_code, 200)

    def test_same_jwt_sees_grant_and_revocation(self):
        token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
        self.client.credentials()
        self.client.force_authenticate(self.root)
        role = self.client.post(reverse("admin-role-list"), {"name": "JWT role"}, format="json").data
        permissions_url = reverse("admin-role-permissions", args=[role["id"]])
        self.client.post(reverse("admin-role-membership", args=[role["id"]]), {"user_id": self.user.pk, "operation": "assign", "version": 1}, format="json")
        self.assertEqual(self.client.put(permissions_url, {"version": 2, "permissions": ["gitira_list_roles"]}, format="json").status_code, 200)
        self.client.force_authenticate(user=None)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 200)
        self.client.credentials()
        self.client.force_authenticate(self.root)
        self.assertEqual(self.client.put(permissions_url, {"version": 3, "permissions": []}, format="json").status_code, 200)
        self.client.force_authenticate(user=None)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)
