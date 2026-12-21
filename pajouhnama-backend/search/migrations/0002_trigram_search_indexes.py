from django.db import migrations


def create_indexes(apps, schema_editor):
    if schema_editor.connection.vendor != "postgresql":
        return
    schema_editor.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    schema_editor.execute("CREATE INDEX IF NOT EXISTS opportunity_search_text_trgm ON opportunities_opportunity USING gin (search_text gin_trgm_ops)")
    schema_editor.execute("CREATE INDEX IF NOT EXISTS research_need_search_text_trgm ON research_needs_researchneed USING gin (search_text gin_trgm_ops)")


def drop_indexes(apps, schema_editor):
    if schema_editor.connection.vendor == "postgresql":
        schema_editor.execute("DROP INDEX IF EXISTS opportunity_search_text_trgm")
        schema_editor.execute("DROP INDEX IF EXISTS research_need_search_text_trgm")


class Migration(migrations.Migration):
    dependencies = [("search", "0001_initial"), ("opportunities", "0003_alter_amendment_opportunity"), ("research_needs", "0002_initial")]
    operations = [migrations.RunPython(create_indexes, drop_indexes)]
