from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import RoleAssignment, RoleMetadata


class RoleAssignmentApiTests(APITestCase):
    def setUp(self):
        users = get_user_model()
        self.root = users.objects.create_superuser(username="assignment-root", password="test-only-password")
        self.manager = users.objects.create_user(username="assignment-manager")
        self.target = users.objects.create_user(username="assignment-target")
        self.plain_target = users.objects.create_user(username="assignment-plain-target")
        self.normal_target = users.objects.create_user(username="assignment-normal-target")
        self.delegate = Group.objects.create(name="Assignment delegate")
        self.delegate.permissions.add(
            *Permission.objects.filter(
                content_type__app_label="auth",
                codename__in=[
                "gitira_assign_role",
                "gitira_remove_role",
                "gitira_list_roles",
                "gitira_view_role",
            ],
            )
        )
        self.manager.groups.add(self.delegate)
        self.viewer = users.objects.create_user(username="assignment-viewer")
        self.viewer.groups.add(Group.objects.get(name="Admin"), self.delegate)
        self.custom = Group.objects.create(name="Assignment custom")
        RoleMetadata.objects.create(group=self.custom)
        self.custom.permissions.add(
            *Permission.objects.filter(
                content_type__app_label="auth",
                codename__in=["gitira_list_roles", "gitira_view_role"],
            )
        )
        self.privileged = Group.objects.create(name="Assignment privileged")
        self.privileged.permissions.add(
            Permission.objects.get(content_type__app_label="auth", codename="gitira_assign_role")
        )
        self.target.groups.add(self.privileged)

    def _change(self, user, role, operation, pk=None):
        self.client.force_authenticate(user)
        return self.client.post(
            reverse("admin-user-role-assignment", args=[pk or self.plain_target.pk]),
            {"role_id": role.pk, "operation": operation},
            format="json",
        )

    def test_assignable_roles_expose_current_assignment_and_restrictions(self):
        response = self._assignable(self.viewer, self.normal_target.pk)
        self.assertEqual(response.status_code, 200)
        roles = {item["name"]: item for item in response.data["roles"]}
        self.assertIn(self.custom.name, roles)
        self.assertTrue(roles[self.custom.name]["can_grant"])
        self.assertTrue(roles["Admin"]["protected"])
        self.assertFalse(roles[self.privileged.name]["can_grant"])
        self.assertEqual(response.data["current_roles"], [])

    def _assignable(self, user, pk=None):
        self.client.force_authenticate(user)
        return self.client.get(reverse("admin-user-assignable-roles", args=[pk or self.target.pk]))

    def test_delegated_manager_assigns_custom_role_then_duplicate_and_revoke(self):
        response = self._change(self.manager, self.custom, "assign", self.plain_target.pk)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["role_id"], self.custom.pk)
        self.assertTrue(RoleAssignment.objects.filter(user=self.plain_target, role=self.custom, revoked_at__isnull=True).exists())
        self.assertEqual(self.plain_target.groups.filter(pk=self.custom.pk).exists(), True)
        self.assertEqual(RoleMetadata.objects.get(group=self.custom).version, 2)

        duplicate = self._change(self.manager, self.custom, "assign", self.plain_target.pk)
        self.assertEqual(duplicate.status_code, 400)

        revoked = self._change(self.manager, self.custom, "revoke", self.plain_target.pk)
        self.assertEqual(revoked.status_code, 200)
        self.assertFalse(self.plain_target.groups.filter(pk=self.custom.pk).exists())
        self.assertFalse(RoleAssignment.objects.filter(user=self.plain_target, role=self.custom, revoked_at__isnull=True).exists())

    def test_non_superuser_cannot_modify_privileged_target(self):
        response = self._change(self.manager, self.custom, "assign", self.target.pk)
        self.assertEqual(response.status_code, 403)
        self.assertFalse(self.target.groups.filter(pk=self.custom.pk).exists())

        self.client.force_authenticate(self.root)
        response = self.client.post(
            reverse("admin-user-role-assignment", args=[self.target.pk]),
            {"role_id": self.custom.pk, "operation": "assign"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.target.groups.filter(pk=self.custom.pk).exists())

    def test_create_user_accepts_custom_role_and_records_assignment(self):
        self.client.force_authenticate(self.root)
        response = self.client.post(
            "/api/v1/admin/users/",
            {
                "username": "assignment-created",
                "password": "strong-password-123",
                "roles": [self.custom.name],
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        created = get_user_model().objects.get(username="assignment-created")
        self.assertTrue(created.groups.filter(pk=self.custom.pk).exists())
        self.assertTrue(
            RoleAssignment.objects.filter(user=created, role=self.custom, revoked_at__isnull=True).exists()
        )

    def test_create_assignable_roles_include_custom_and_privilege_flags(self):
        self.client.force_authenticate(self.viewer)
        response = self.client.get("/api/v1/admin/users/assignable-roles/")
        self.assertEqual(response.status_code, 200)
        roles = {item["name"]: item for item in response.data["roles"]}
        self.assertTrue(roles[self.custom.name]["can_grant"])
        self.assertFalse(roles["Admin"]["can_grant"])
        self.assertEqual(response.data["current_roles"], [])

    def test_role_assignment_validates_unknown_inactive_and_self(self):
        self.client.force_authenticate(self.manager)
        unknown = self.client.post(
            reverse("admin-user-role-assignment", args=[self.plain_target.pk]),
            {"role_id": 999999, "operation": "assign"},
            format="json",
        )
        self.assertEqual(unknown.status_code, 400)

        inactive = get_user_model().objects.create_user(username="assignment-inactive", is_active=False)
        self.client.force_authenticate(self.manager)
        inactive_response = self.client.post(
            reverse("admin-user-role-assignment", args=[inactive.pk]),
            {"role_id": self.custom.pk, "operation": "assign"},
            format="json",
        )
        self.assertEqual(inactive_response.status_code, 400)

        self.client.force_authenticate(self.plain_target)
        self.assertEqual(
            self.client.post(
                reverse("admin-user-role-assignment", args=[self.plain_target.pk]),
                {"role_id": self.custom.pk, "operation": "revoke"},
                format="json",
            ).status_code,
            403,
        )