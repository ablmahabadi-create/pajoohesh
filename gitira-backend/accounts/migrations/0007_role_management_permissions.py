from django.db import migrations


PERMISSIONS = (
    ("gitira_create_role", "Can create custom roles"),
    ("gitira_update_role", "Can update custom roles"),
    ("gitira_delete_role", "Can delete custom roles"),
    ("gitira_duplicate_role", "Can duplicate custom roles"),
    ("gitira_assign_role", "Can assign custom roles"),
    ("gitira_remove_role", "Can remove custom roles"),
    ("gitira_view_role_catalog", "Can view role permission catalog"),
    ("gitira_manage_role_permissions", "Can manage role permissions"),
    ("gitira_view_role_permissions", "Can view role permissions"),
)


def forwards(apps, schema_editor):
    alias = schema_editor.connection.alias
    group = apps.get_model("auth", "Group")
    content_type = apps.get_model("contenttypes", "ContentType").objects.db_manager(alias).get_for_model(group)
    permissions = apps.get_model("auth", "Permission").objects.using(alias)
    for codename, name in PERMISSIONS:
        permission, created = permissions.get_or_create(content_type=content_type, codename=codename, defaults={"name": name})
        if not created and permission.name != name:
            raise RuntimeError(f"Permission collision: {codename}")


def backwards(apps, schema_editor):
    apps.get_model("auth", "Permission").objects.using(schema_editor.connection.alias).filter(content_type__app_label="auth", content_type__model="group", codename__in=[code for code, _ in PERMISSIONS]).delete()


class Migration(migrations.Migration):
    dependencies = [("accounts", "0006_role_authorization")]
    operations = [migrations.RunPython(forwards, backwards)]
