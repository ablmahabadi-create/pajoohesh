from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone
from django.db.models import Q
from django.db.models.expressions import F


def backfill(apps, schema_editor):
    from accounts.membership import reconcile_legacy_assignments

    reconcile_legacy_assignments()


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0009_role_metadata_display_name"),
        ("organizations", "0002_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="RoleAssignment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("source", models.CharField(default="api", max_length=20, db_index=True)),
                ("scope", models.CharField(choices=[("global", "Global"), ("organization", "Organization")], default="global", max_length=20)),
                ("reason", models.CharField(blank=True, max_length=500)),
                ("starts_at", models.DateTimeField(default=django.utils.timezone.now)),
                ("ends_at", models.DateTimeField(blank=True, null=True)),
                ("revoked_at", models.DateTimeField(blank=True, null=True)),
                ("revoke_reason", models.CharField(blank=True, max_length=500)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("granted_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to=settings.AUTH_USER_MODEL)),
                ("revoked_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to=settings.AUTH_USER_MODEL)),
                ("organization", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="role_memberships", to="organizations.organization")),
                ("role", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="role_assignments", to="auth.group")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="role_assignments", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
            managers=[],
        ),
        migrations.AddConstraint(
            model_name="roleassignment",
            constraint=models.CheckConstraint(condition=(Q(scope="global", organization__isnull=True) | Q(scope="organization", organization__isnull=False)), name="role_assignment_scope_organization_consistency"),
        ),
        migrations.AddConstraint(
            model_name="roleassignment",
            constraint=models.CheckConstraint(condition=Q(ends_at__isnull=True) | Q(ends_at__gt=F("starts_at")), name="role_assignment_end_after_start"),
        ),
        migrations.AddConstraint(
            model_name="roleassignment",
            constraint=models.UniqueConstraint(condition=Q(revoked_at__isnull=True), fields=["user", "role", "scope", "organization"], name="unique_active_role_assignment"),
        ),
        migrations.RunPython(backfill, migrations.RunPython.noop),
    ]