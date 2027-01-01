from django.db import migrations, models
import django.db.models.deletion


PERMISSIONS = (
    ("gitira_list_roles", "Can list roles"),
    ("gitira_view_role", "Can view role details"),
    ("gitira_view_role_members", "Can view role members"),
)
SYSTEM_ROLES = ("Super Admin", "Admin", "Editor", "Reviewer", "Source Manager", "Support")


def forwards(apps, schema_editor):
    alias = schema_editor.connection.alias
    Group = apps.get_model("auth", "Group")
    Permission = apps.get_model("auth", "Permission")
    ContentType = apps.get_model("contenttypes", "ContentType")
    Metadata = apps.get_model("accounts", "RoleMetadata")
    content_type = ContentType.objects.db_manager(alias).get_for_model(Group)
    permissions = []
    for codename, name in PERMISSIONS:
        permission, created = Permission.objects.using(alias).get_or_create(content_type=content_type, codename=codename, defaults={"name": name})
        if not created and permission.name != name:
            raise RuntimeError(f"Permission already exists: {codename}")
        permissions.append(permission)
    for group in Group.objects.using(alias).all().iterator():
        Metadata.objects.using(alias).get_or_create(group=group, defaults={"protected": group.name in SYSTEM_ROLES})
        if group.name in ("Admin", "Super Admin"):
            group.permissions.add(*permissions)


def backwards(apps, schema_editor):
    Permission = apps.get_model("auth", "Permission")
    Permission.objects.using(schema_editor.connection.alias).filter(content_type__app_label="auth", content_type__model="group", codename__in=[item[0] for item in PERMISSIONS]).delete()


class Migration(migrations.Migration):
    dependencies = [("accounts", "0005_seed_role_groups"), ("auth", "0012_alter_user_first_name_max_length"), ("contenttypes", "0002_remove_content_type_name")]
    operations = [
        migrations.CreateModel(name="RoleMetadata", fields=[("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")), ("protected", models.BooleanField(default=False)), ("version", models.PositiveIntegerField(default=1)), ("group", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="gitira_role_metadata", to="auth.group"))]),
        migrations.RunPython(forwards, backwards),
    ]
