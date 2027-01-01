from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TransactionTestCase


class RoleMigrationTests(TransactionTestCase):
    def test_upgrade_preserves_existing_membership_and_permissions(self):
        executor = MigrationExecutor(connection)
        executor.migrate([("accounts", "0005_seed_role_groups")])
        old_apps = executor.loader.project_state([("accounts", "0005_seed_role_groups")]).apps
        group = old_apps.get_model("auth", "Group").objects.create(name="Migration test role")
        user = old_apps.get_model("auth", "User").objects.create(username="migration-test-user")
        user.groups.add(group)
        permission = old_apps.get_model("auth", "Permission").objects.get(content_type__app_label="auth", codename="add_group")
        group.permissions.add(permission)
        try:
            executor = MigrationExecutor(connection)
            executor.migrate([("accounts", "0008_role_metadata_details")])
            apps = executor.loader.project_state([("accounts", "0008_role_metadata_details")]).apps
            migrated = apps.get_model("auth", "Group").objects.get(pk=group.pk)
            metadata = apps.get_model("accounts", "RoleMetadata").objects.get(group_id=group.pk)
            self.assertTrue(migrated.user_set.filter(pk=user.pk).exists())
            self.assertTrue(migrated.permissions.filter(pk=permission.pk).exists())
            self.assertFalse(migrated.permissions.filter(codename__startswith="gitira_").exists())
            self.assertIsNone(metadata.created_at)
            self.assertIsNone(metadata.created_by_id)
            self.assertEqual(apps.get_model("auth", "Permission").objects.filter(content_type__app_label="auth", codename__in=("gitira_create_role", "gitira_delete_role")).count(), 2)
            executor = MigrationExecutor(connection)
            executor.migrate([("accounts", "0008_role_metadata_details")])
        finally:
            executor = MigrationExecutor(connection)
            executor.migrate(executor.loader.graph.leaf_nodes())
