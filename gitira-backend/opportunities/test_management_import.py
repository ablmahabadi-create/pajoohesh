import json

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient

from audit.models import ImportBatch

from .models import Opportunity


IMPORT_URL = "/api/v1/editorial/import/opportunities/"
BATCHES_URL = "/api/v1/editorial/import/batches/"


def _row(**overrides):
    row = {
        "slug": "imported-1",
        "internal_id": "imported-1",
        "original_title": "Imported Opportunity",
        "opportunity_type": "open_grant",
    }
    row.update(overrides)
    return row


class ManagementImportTests(TestCase):
    def setUp(self):
        self.editor = get_user_model().objects.create_user(username="editor")
        self.editor.groups.add(Group.objects.get_or_create(name="Editor")[0])
        self.client = APIClient()
        self.client.force_authenticate(self.editor)

    def test_preview_does_not_write(self):
        response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": [_row()], "preview": True},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["ok"])
        self.assertEqual(response.data["would_create"], 1)
        self.assertEqual(Opportunity.objects.count(), 0)
        self.assertEqual(ImportBatch.objects.count(), 0)

    def test_csv_apply_creates_and_records_batch(self):
        csv_content = (
            "slug,internal_id,original_title,opportunity_type\n"
            "csv-1,csv-1,CSV Opportunity,open_grant\n"
        )
        response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "csv", "content": csv_content, "preview": False},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["created"], 1)
        self.assertTrue(Opportunity.objects.filter(slug="csv-1").exists())
        batch = ImportBatch.objects.get(pk=response.data["batch_id"])
        self.assertEqual(batch.status, ImportBatch.STATUS_APPLIED)
        self.assertEqual(batch.created_rows, 1)

    def test_json_apply_updates_existing_and_bumps_version(self):
        existing = Opportunity.objects.create(
            slug="upd-1", internal_id="upd-1", original_title="Old", opportunity_type="open_grant"
        )
        payload = json.dumps([_row(slug="upd-1", internal_id="upd-1", original_title="New")])
        response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "content": payload, "preview": False},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["updated"], 1)
        existing.refresh_from_db()
        self.assertEqual(existing.original_title, "New")
        self.assertEqual(existing.version, 2)

    def test_invalid_row_reports_errors_and_applies_nothing(self):
        rows = [_row(), _row(slug="bad", internal_id="bad", opportunity_type="not-a-type")]
        response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": rows, "preview": False},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.data["ok"])
        self.assertEqual(len(response.data["errors"]), 1)
        self.assertEqual(response.data["errors"][0]["row"], 2)
        self.assertEqual(Opportunity.objects.count(), 0)
        batch = ImportBatch.objects.get(pk=response.data["batch_id"])
        self.assertEqual(batch.status, ImportBatch.STATUS_FAILED)

    def test_unknown_fields_are_rejected(self):
        response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": [_row(bogus="x")], "preview": False},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("unsupported_fields", response.data["errors"][0]["errors"])
        self.assertEqual(Opportunity.objects.count(), 0)

    def test_rollback_deletes_created_and_restores_updated(self):
        existing = Opportunity.objects.create(
            slug="rb-1", internal_id="rb-1", original_title="Original", opportunity_type="open_grant"
        )
        rows = [
            _row(slug="new-1", internal_id="new-1", original_title="Created"),
            _row(slug="rb-1", internal_id="rb-1", original_title="Overwritten"),
        ]
        apply_response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": rows, "preview": False},
            format="json",
        )
        self.assertEqual(apply_response.status_code, 200)
        batch_id = apply_response.data["batch_id"]
        self.assertTrue(Opportunity.objects.filter(slug="new-1").exists())
        existing.refresh_from_db()
        self.assertEqual(existing.original_title, "Overwritten")

        rollback = self.client.post(f"{BATCHES_URL}{batch_id}/rollback/", {}, format="json")
        self.assertEqual(rollback.status_code, 200)
        self.assertFalse(Opportunity.objects.filter(slug="new-1").exists())
        existing.refresh_from_db()
        self.assertEqual(existing.original_title, "Original")
        batch = ImportBatch.objects.get(pk=batch_id)
        self.assertEqual(batch.status, ImportBatch.STATUS_ROLLED_BACK)

    def test_rollback_twice_is_rejected(self):
        apply_response = self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": [_row()], "preview": False},
            format="json",
        )
        batch_id = apply_response.data["batch_id"]
        self.assertEqual(self.client.post(f"{BATCHES_URL}{batch_id}/rollback/", {}, format="json").status_code, 200)
        self.assertEqual(self.client.post(f"{BATCHES_URL}{batch_id}/rollback/", {}, format="json").status_code, 400)

    def test_non_editor_is_forbidden(self):
        user = get_user_model().objects.create_user(username="plain")
        client = APIClient()
        client.force_authenticate(user)
        response = client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": [_row()], "preview": True},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_batch_list_endpoint(self):
        self.client.post(
            IMPORT_URL,
            {"dataset": "opportunities", "format": "json", "rows": [_row()], "preview": False},
            format="json",
        )
        response = self.client.get(BATCHES_URL)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["results"]), 1)
