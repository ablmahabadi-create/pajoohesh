from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import RoleMetadata


class RoleLifecycleTests(APITestCase):
    def setUp(self):
        users = get_user_model()
        self.root = users.objects.create_superuser(username="root-test", password="test-only-password")
        self.manager = users.objects.create_user(username="delegated-test")
        self.subject = users.objects.create_user(username="subject-test")
        self.role = Group.objects.create(name="Custom test")
        RoleMetadata.objects.create(group=self.role)

    def grant(self, *codes):
        group = Group.objects.create(name=f"Delegated test {self.manager.pk}")
        group.permissions.add(*Permission.objects.filter(content_type__app_label="auth", codename__in=codes))
        self.manager.groups.add(group)
        self.client.force_authenticate(get_user_model().objects.get(pk=self.manager.pk))

    def test_create_does_not_allow_other_mutations(self):
        self.grant("gitira_create_role")
        response = self.client.post(reverse("admin-role-list"), {"name": "  Research  "}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["name"], "Research")
        self.assertFalse(Group.objects.get(pk=response.data["id"]).permissions.exists())
        self.assertEqual(self.client.post(reverse("admin-role-list"), {"name": "research"}, format="json").status_code, 400)
        self.assertEqual(self.client.delete(reverse("admin-role-detail", args=[self.role.pk]), {"version": 1}, format="json").status_code, 403)

    def test_duplication_copies_only_permissions_and_deletion_checks_members_and_version(self):
        self.client.force_authenticate(self.root)
        permission = Permission.objects.get(content_type__app_label="auth", codename="gitira_list_roles")
        self.role.permissions.add(permission)
        self.subject.groups.add(self.role)
        response = self.client.post(reverse("admin-role-duplicate", args=[self.role.pk]), {"name": "Copy", "version": 1}, format="json")
        self.assertEqual(response.status_code, 201)
        copy = Group.objects.get(pk=response.data["id"])
        self.assertEqual(list(copy.permissions.all()), [permission])
        self.assertFalse(copy.user_set.exists())
        self.assertEqual(self.client.delete(reverse("admin-role-detail", args=[self.role.pk]), {"version": 1}, format="json").status_code, 400)
        self.assertEqual(self.client.delete(reverse("admin-role-detail", args=[copy.pk]), {"version": 2}, format="json").status_code, 409)
        self.assertEqual(self.client.delete(reverse("admin-role-detail", args=[copy.pk]), {"version": 1}, format="json").status_code, 204)
        protected = Group.objects.get(name="Admin")
        self.assertEqual(self.client.delete(reverse("admin-role-detail", args=[protected.pk]), {"version": 1}, format="json").status_code, 403)

    def test_delegated_permissions_do_not_allow_escalation_or_edit_own_role(self):
        self.grant("gitira_manage_role_permissions", "gitira_list_roles", "gitira_update_role")
        url = reverse("admin-role-permissions", args=[self.role.pk])
        self.assertEqual(self.client.put(url, {"version": 1, "permissions": ["gitira_create_role"]}, format="json").status_code, 400)
        self.assertEqual(self.client.put(url, {"version": 1, "permissions": ["gitira_list_roles"]}, format="json").status_code, 200)
        self.manager.groups.add(self.role)
        self.client.force_authenticate(get_user_model().objects.get(pk=self.manager.pk))
        self.assertEqual(self.client.patch(reverse("admin-role-detail", args=[self.role.pk]), {"name": "Escalated", "version": 2}, format="json").status_code, 403)

    def test_membership_requires_user_admin_and_independent_permission(self):
        self.grant("gitira_assign_role")
        url = reverse("admin-role-membership", args=[self.role.pk])
        data = {"user_id": self.subject.pk, "operation": "assign", "version": 1}
        plain = get_user_model().objects.create_user(username="plain-delegate")
        plain.user_permissions.add(*Permission.objects.filter(content_type__app_label="auth", codename="gitira_assign_role"))
        self.client.force_authenticate(plain)
        self.assertEqual(self.client.post(url, data, format="json").status_code, 403)
        self.client.force_authenticate(get_user_model().objects.get(pk=self.manager.pk))
        self.assertEqual(self.client.post(url, data, format="json").status_code, 200)
        self.assertEqual(self.client.post(url, data, format="json").status_code, 409)
        data["version"] = 2
        self.assertEqual(self.client.post(url, data, format="json").status_code, 400)
        self.manager.groups.add(Group.objects.get(name="Admin"))
        revoke_group = Group.objects.create(name=f"Revoke delegate {self.manager.pk}")
        revoke_group.permissions.add(Permission.objects.get(codename="gitira_remove_role"))
        self.manager.groups.add(revoke_group)
        self.client.force_authenticate(get_user_model().objects.get(pk=self.manager.pk))
        data["operation"] = "revoke"
        self.assertEqual(self.client.post(url, data, format="json").status_code, 200)

    def test_undelegable_existing_permission_cannot_be_duplicated(self):
        self.role.permissions.add(Permission.objects.get(content_type__app_label="auth", codename="gitira_delete_role"))
        self.grant("gitira_duplicate_role")
        response = self.client.post(reverse("admin-role-duplicate", args=[self.role.pk]), {"name": "Unsafe", "version": 1}, format="json")
        self.assertEqual(response.status_code, 403)
        self.assertFalse(Group.objects.filter(name="Unsafe").exists())
