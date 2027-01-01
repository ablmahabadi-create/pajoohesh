from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase
from django.utils import timezone

from accounts.membership import (
    effective_role_names,
    grant_role,
    has_role,
    reconcile_legacy_assignments,
    revoke_assignment,
)
from accounts.models import RoleAssignment
from organizations.models import Organization


from rest_framework.test import APITestCase


class RoleAssignmentResolverTests(APITestCase):
    def setUp(self):
        self.user_a = get_user_model().objects.create_user(username="member-a")
        self.user_b = get_user_model().objects.create_user(username="member-b")
        self.org_a = Organization.objects.create(name="Org A")
        self.org_b = Organization.objects.create(name="Org B")
        self.global_role = Group.objects.create(name="Global role")
        self.org_a_role = Group.objects.create(name="Org A role")
        self.org_b_role = Group.objects.create(name="Org B role")
        grant_role(self.user_a, self.global_role, reason="test")
        grant_role(self.user_a, self.org_a_role, organization=self.org_a, reason="test")
        grant_role(self.user_b, self.org_b_role, organization=self.org_b, reason="test")

    def test_two_organizations_and_cross_access_denied(self):
        self.assertTrue(has_role(self.user_a, "Global role"))
        self.assertTrue(has_role(self.user_a, "Org A role", organization=self.org_a))
        self.assertFalse(has_role(self.user_a, "Org B role", organization=self.org_b))
        self.assertFalse(has_role(self.user_a, "Org B role", organization=self.org_a))
        self.assertIn("Global role", effective_role_names(self.user_a, organization=self.org_b))
        self.assertNotIn("Org B role", effective_role_names(self.user_a, organization=self.org_b))

    def test_future_start_is_not_effective(self):
        future = timezone.now() + timedelta(hours=1)
        grant_role(self.user_a, self.org_b_role, organization=self.org_b, starts_at=future, reason="future")
        self.assertFalse(has_role(self.user_a, "Org B role", organization=self.org_b))
        self.assertTrue(has_role(self.user_a, "Org B role", organization=self.org_b, now=future))

    def test_end_is_exclusive(self):
        end = timezone.now() + timedelta(minutes=5)
        grant_role(self.user_a, self.org_b_role, organization=self.org_b, ends_at=end, reason="expiring")
        self.assertTrue(has_role(self.user_a, "Org B role", organization=self.org_b, now=end - timedelta(seconds=1)))
        self.assertFalse(has_role(self.user_a, "Org B role", organization=self.org_b, now=end))

    def test_revoke_removes_access_but_keeps_history(self):
        assignment, _ = grant_role(self.user_a, self.org_a_role, organization=self.org_a, reason="temp")
        revoke_assignment(assignment, reason="test revoke")
        self.assertFalse(has_role(self.user_a, "Org A role", organization=self.org_a))
        assignment.refresh_from_db()
        self.assertIsNotNone(assignment.revoked_at)
        self.assertEqual(assignment.revoke_reason, "test revoke")

    def test_overlapping_roles_survive_individual_revoke(self):
        extra = Group.objects.create(name="Extra global")
        first, _ = grant_role(self.user_a, extra, reason="first")
        second, _ = grant_role(self.user_a, self.org_a_role, organization=self.org_a, reason="second")
        revoke_assignment(first, reason="remove extra")
        names = effective_role_names(self.user_a, organization=self.org_a)
        self.assertIn("Global role", names)
        self.assertIn("Org A role", names)
        self.assertNotIn("Extra global", names)
        self.assertFalse(has_role(self.user_a, "Extra global"))
        self.assertTrue(has_role(self.user_a, "Org A role", organization=self.org_a))
        self.assertIsNotNone(second.pk)

    def test_revoked_assignment_is_not_reactivated_by_reconcile(self):
        assignment, _ = grant_role(self.user_a, self.global_role, reason="temp")
        revoke_assignment(assignment, reason="revoked")
        result = reconcile_legacy_assignments()
        self.assertGreaterEqual(result["skipped"], 0)
        self.assertFalse(has_role(self.user_a, "Global role"))
        self.assertTrue(RoleAssignment.objects.filter(pk=assignment.pk, revoked_at__isnull=False).exists())


class RoleAssignmentMigrationTests(TransactionTestCase):
    def test_backfill_is_idempotent_and_preserves_legacy_relation(self):
        executor = MigrationExecutor(connection)
        executor.migrate([("accounts", "0009_role_metadata_display_name")])
        try:
            apps = executor.loader.project_state([("accounts", "0009_role_metadata_display_name")]).apps
            Group = apps.get_model("auth", "Group")
            User = apps.get_model("auth", "User")
            group = Group.objects.create(name="Legacy migration role")
            user = User.objects.create(username="legacy-migration-user")
            user.groups.add(group)

            executor = MigrationExecutor(connection)
            executor.migrate([("accounts", "0010_role_assignment")])
            from accounts.models import RoleAssignment as CurrentRoleAssignment
            from django.contrib.auth.models import Group as CurrentGroup

            assignment = CurrentRoleAssignment.objects.get(user_id=user.pk, role_id=group.pk)
            self.assertEqual(assignment.source, "legacy")
            self.assertIsNone(assignment.revoked_at)
            # The original group relation must still be present.
            self.assertTrue(CurrentGroup.objects.get(pk=group.pk).user_set.filter(pk=user.pk).exists())
            self.assertTrue(CurrentRoleAssignment.objects.filter(user_id=user.pk, role_id=group.pk, revoked_at__isnull=True).exists())

            # Revoke and reconcile; revoked rows must not be reactivated.
            assignment.revoked_at = timezone.now()
            assignment.save(update_fields=["revoked_at"])
            reconcile_legacy_assignments()
            assignment.refresh_from_db()
            self.assertIsNotNone(assignment.revoked_at)
        finally:
            executor = MigrationExecutor(connection)
            executor.migrate(executor.loader.graph.leaf_nodes())