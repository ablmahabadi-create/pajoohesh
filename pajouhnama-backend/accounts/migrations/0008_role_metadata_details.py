from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("accounts", "0007_role_management_permissions"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.AddField(model_name="rolemetadata", name="description", field=models.CharField(blank=True, default="", max_length=2000)),
        migrations.AddField(model_name="rolemetadata", name="created_at", field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name="rolemetadata", name="updated_at", field=models.DateTimeField(blank=True, null=True)),
        migrations.AddField(model_name="rolemetadata", name="created_by", field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to=settings.AUTH_USER_MODEL)),
        migrations.AddField(model_name="rolemetadata", name="updated_by", field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to=settings.AUTH_USER_MODEL)),
    ]
