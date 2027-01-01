from datetime import datetime, timezone as dt_timezone
from io import StringIO
import json

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.core.management import call_command
from django.urls import reverse
from rest_framework.test import APITestCase

from common.permission_policy import OPERATIONS, catalogue, evaluate


class PermissionPolicyTests(APITestCase):
    def setUp(self):
        self.user_model = get_user_model()
        self.admin = self.user_model.objects.create_user(username="policy-admin")
        self.editor = self.user_model.objects.create_user(username="policy-editor")
        self.plain = self.user_model.objects.create_user(username="policy-plain")
        self.overlap = self.user_model.objects.create_user(username="policy-overlap")
        self.admin.groups.add(Group.objects.get(name="Admin"))
        self.editor.groups.add(Group.objects.get(name="Editor"))
        self.overlap.groups.add(Group.objects.get(name="Admin"), Group.objects.get(name="Editor"))

    def permission(self, codename):
        return Permission.objects.get(
            content_type__app_label="auth", codename=codename
        )

    def grant_group_permission(self, group, codename):
        group.permissions.add(self.permission(codename))

    def test_overlapping_roles_are_all_reported(self):
        self.grant_group_permission(Group.objects.get(name="Editor"), "gitira_view_role")
        decision = evaluate(self.overlap, "role.retrieve")
        self.assertTrue(decision.allowed)
        self.assertEqual(decision.reason_code, "allowed_role")
        self.assertEqual(set(decision.role_sources), {"Admin", "Editor"})
        self.assertEqual(decision.permission_source, "group")

    def test_custom_role_survives_rename(self):
        custom = Group.objects.create(name="Legacy research title")
        self.grant_group_permission(custom, "gitira_list_roles")
        custom_user = self.user_model.objects.create_user(username="policy-custom")
        custom_user.groups.add(custom)
        before = evaluate(custom_user, "role.list")
        self.assertTrue(before.allowed)
        self.assertEqual(before.role_sources, ("Legacy research title",))

        custom.name = "Research lead"
        custom.save(update_fields=["name"])
        decision = evaluate(custom_user, "role.list")
        self.assertTrue(decision.allowed)
        self.assertEqual(decision.role_sources, ("Research lead",))

    def test_direct_permission_only_is_not_enough(self):
        self.plain.user_permissions.add(self.permission("gitira_list_roles"))
        decision = evaluate(self.plain, "role.list")
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "permission_missing")
        self.assertEqual(decision.role_sources, ())

    def test_revoking_membership_revokes_decision(self):
        custom = Group.objects.create(name="Temporary reviewer")
        self.grant_group_permission(custom, "gitira_view_role")
        self.editor.groups.add(custom)
        self.assertTrue(evaluate(self.editor, "role.retrieve").allowed)
        self.editor.groups.remove(custom)
        decision = evaluate(self.editor, "role.retrieve")
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "permission_missing")

    def test_inactive_user_is_rejected(self):
        self.editor.is_active = False
        self.editor.save(update_fields=["is_active"])
        decision = evaluate(self.editor, "role.retrieve")
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "inactive")

    def test_unknown_operation_is_rejected(self):
        decision = evaluate(self.admin, "role.does_not_exist")
        self.assertFalse(decision.allowed)
        self.assertEqual(decision.reason_code, "unknown_operation")

    def test_superuser_bypass(self):
        root = self.user_model.objects.create_superuser(username="policy-root", password="test-only-password")
        decision = evaluate(root, "role.create")
        self.assertTrue(decision.allowed)
        self.assertEqual(decision.reason_code, "superuser")
        self.assertEqual(decision.role_sources, ("superuser",))

    def test_decision_includes_instant(self):
        at = datetime(2027, 1, 1, tzinfo=dt_timezone.utc)
        decision = evaluate(self.admin, "role.list", at=at)
        self.assertEqual(decision.decided_at, at)

    def test_api_behavior_unchanged_while_engine_is_not_enabled(self):
        # Existing endpoints still honor Django permissions. The engine is a
        # strict role policy and is not wired into the views yet, so direct-only
        # access remains a documented divergence rather than a silent change.
        self.plain.user_permissions.add(self.permission("gitira_list_roles"))
        self.client.force_authenticate(self.plain)
        response = self.client.get(reverse("admin-role-list"))
        self.assertEqual(response.status_code, 200)
        self.assertFalse(evaluate(self.plain, "role.list").allowed)

        self.client.force_authenticate(self.editor)
        self.assertEqual(self.client.get(reverse("admin-role-list")).status_code, 403)

    def test_catalogue_is_read_only_and_complete(self):
        items = catalogue()
        self.assertEqual({item["code"] for item in items}, set(OPERATIONS))
        self.assertTrue(all(item["permission"].startswith("auth.gitira_") for item in items))

    def test_decision_does_not_mutate_groups(self):
        before = set(Group.objects.values_list("name", flat=True))
        self.grant_group_permission(Group.objects.get(name="Editor"), "gitira_view_role")
        evaluate(self.admin, "role.retrieve")
        self.assertEqual(set(Group.objects.values_list("name", flat=True)), before)

    def test_catalogue_command_check_passes(self):
        output = StringIO()
        call_command("permission_catalogue", "--check", stdout=output)
        payload = json.loads(output.getvalue())
        self.assertEqual(payload["checked"], 12)
        self.assertEqual(payload["missing"], [])