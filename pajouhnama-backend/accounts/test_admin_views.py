from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from audit.models import AuditLog

User = get_user_model()
STRONG_PASSWORD = "Str0ng-Passw0rd!x"


class AdminUserApiTests(APITestCase):
    def setUp(self):
        self.super_admin = User.objects.create_user(
            username="superadmin", email="super@example.com", password=STRONG_PASSWORD
        )
        self.super_admin.groups.add(Group.objects.get_or_create(name="Super Admin")[0])

        self.admin = User.objects.create_user(
            username="adminuser", email="admin@example.com", password=STRONG_PASSWORD
        )
        self.admin.groups.add(Group.objects.get_or_create(name="Admin")[0])

        self.plain_user = User.objects.create_user(
            username="plain", email="plain@example.com", password=STRONG_PASSWORD
        )

    def _payload(self, **overrides):
        data = {
            "username": "newuser",
            "email": "newuser@example.com",
            "password": STRONG_PASSWORD,
            "first_name": "New",
            "last_name": "User",
            "roles": ["Editor"],
        }
        data.update(overrides)
        return data

    def test_list_and_search_users(self):
        self.client.force_authenticate(self.admin)
        url = reverse("admin-user-list")
        response = self.client.get(url, {"search": "plain"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([row["username"] for row in response.data["results"]], ["plain"])

    def test_create_user_success_sets_roles_and_audit(self):
        self.client.force_authenticate(self.super_admin)
        response = self.client.post(reverse("admin-user-list"), self._payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        created = User.objects.get(username="newuser")
        self.assertTrue(created.check_password(STRONG_PASSWORD))
        self.assertEqual(list(created.groups.values_list("name", flat=True)), ["Editor"])
        self.assertEqual(response.data["username"], "newuser")
        self.assertNotIn("password", response.data)
        self.assertTrue(
            AuditLog.objects.filter(action="admin:user_created", target_id=str(created.pk)).exists()
        )

    def test_create_user_rejects_weak_password(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("admin-user-list"), self._payload(password="123"), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data["error"]["details"])
        self.assertFalse(User.objects.filter(username="newuser").exists())

    def test_create_user_rejects_duplicate_username(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("admin-user-list"), self._payload(username="plain"), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data["error"]["details"])

    def test_create_user_rejects_unknown_role(self):
        self.client.force_authenticate(self.super_admin)
        response = self.client.post(
            reverse("admin-user-list"), self._payload(roles=["Root"]), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("roles", response.data["error"]["details"])

    def test_admin_cannot_grant_privileged_role(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("admin-user-list"), self._payload(roles=["Admin"]), format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(User.objects.filter(username="newuser").exists())

    def test_set_roles_and_activate_deactivate(self):
        self.client.force_authenticate(self.super_admin)

        response = self.client.post(
            reverse("admin-user-roles", args=[self.plain_user.pk]),
            {"roles": ["Editor"]},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(list(self.plain_user.groups.values_list("name", flat=True)), ["Editor"])

        response = self.client.post(reverse("admin-user-deactivate", args=[self.plain_user.pk]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.plain_user.refresh_from_db()
        self.assertFalse(self.plain_user.is_active)

        response = self.client.post(reverse("admin-user-activate", args=[self.plain_user.pk]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.plain_user.refresh_from_db()
        self.assertTrue(self.plain_user.is_active)

    def test_admin_cannot_modify_privileged_account(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(reverse("admin-user-deactivate", args=[self.super_admin.pk]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_cannot_modify_self(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(reverse("admin-user-deactivate", args=[self.admin.pk]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        response = self.client.post(
            reverse("admin-user-roles", args=[self.admin.pk]), {"roles": ["Editor"]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_cannot_grant_privileged_role_via_roles_action(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("admin-user-roles", args=[self.plain_user.pk]),
            {"roles": ["Super Admin"]},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_roles_action_validates_input(self):
        self.client.force_authenticate(self.super_admin)
        response = self.client.post(
            reverse("admin-user-roles", args=[self.plain_user.pk]), {"roles": ["Nope"]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_admin_user_is_forbidden(self):
        self.client.force_authenticate(self.plain_user)
        self.assertEqual(
            self.client.get(reverse("admin-user-list")).status_code, status.HTTP_403_FORBIDDEN
        )
        self.assertEqual(
            self.client.post(reverse("admin-user-list"), self._payload(), format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_anonymous_is_unauthorized(self):
        self.assertEqual(
            self.client.get(reverse("admin-user-list")).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_me_exposes_roles_for_admin_panel_gate(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("auth-me"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["roles"], ["Admin"])
        self.assertFalse(response.data["is_superuser"])

        self.client.force_authenticate(self.super_admin)
        response = self.client.get(reverse("auth-me"))
        self.assertIn("Super Admin", response.data["roles"])

        self.client.force_authenticate(self.plain_user)
        response = self.client.get(reverse("auth-me"))
        self.assertEqual(response.data["roles"], [])
