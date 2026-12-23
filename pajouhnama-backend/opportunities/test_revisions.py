from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from rest_framework.test import APIClient

from .models import ChangeEvent, Opportunity
from .services import apply_status_change
from common.choices import AcceptanceStatus


class RevisionWorkflowTests(TestCase):
    def setUp(self):
        self.editor = get_user_model().objects.create_user(username="editor")
        self.editor.groups.add(Group.objects.get_or_create(name="Editor")[0])
        self.reviewer = get_user_model().objects.create_user(username="reviewer")
        self.reviewer.groups.add(Group.objects.get(name="Editor"))
        self.client = APIClient()
        self.client.force_authenticate(self.editor)
        self.opportunity = Opportunity.objects.create(
            slug="published-1",
            internal_id="published-1",
            original_title="Live Title",
            opportunity_type="open_grant",
            publication_status="published",
        )
        self.base = f"/api/v1/editorial/opportunities/{self.opportunity.pk}/"

    def _create_revision(self, payload=None):
        return self.client.post(
            self.base + "revisions/",
            {"payload": payload or {"original_title": "Proposed Title"}},
            format="json",
        )

    def test_revision_does_not_mutate_live_record(self):
        response = self._create_revision()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], "draft")
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.original_title, "Live Title")
        self.assertEqual(self.opportunity.version, 1)

    def test_full_review_and_publish_flow(self):
        revision_id = self._create_revision().data["id"]
        self.client.force_authenticate(self.reviewer)
        review = self.client.post(
            self.base + f"revisions/{revision_id}/review/", {"review_status": "approved"}, format="json"
        )
        self.assertEqual(review.status_code, 200)
        self.assertEqual(review.data["status"], "approved")

        self.client.force_authenticate(self.editor)
        publish = self.client.post(self.base + f"revisions/{revision_id}/publish/", {}, format="json")
        self.assertEqual(publish.status_code, 200)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.original_title, "Proposed Title")
        self.assertEqual(self.opportunity.version, 2)
        self.assertTrue(
            ChangeEvent.objects.filter(opportunity=self.opportunity, event_type="revision_published").exists()
        )

    def test_publish_requires_approval(self):
        revision_id = self._create_revision().data["id"]
        response = self.client.post(self.base + f"revisions/{revision_id}/publish/", {}, format="json")
        self.assertEqual(response.status_code, 400)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.original_title, "Live Title")

    def test_stale_revision_returns_conflict(self):
        revision_id = self._create_revision().data["id"]
        self.client.post(self.base + f"revisions/{revision_id}/review/", {"review_status": "approved"}, format="json")
        apply_status_change(self.opportunity, AcceptanceStatus.SUSPENDED, actor=self.editor)
        response = self.client.post(self.base + f"revisions/{revision_id}/publish/", {}, format="json")
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.data["error"]["code"], "CONFLICT")

    def test_read_only_fields_rejected(self):
        response = self._create_revision({"publication_status": "published"})
        self.assertEqual(response.status_code, 400)

    def test_revision_list_endpoint(self):
        self._create_revision()
        response = self.client.get(self.base + "revisions/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_non_editor_cannot_create_revision(self):
        user = get_user_model().objects.create_user(username="plain")
        client = APIClient()
        client.force_authenticate(user)
        response = client.post(
            self.base + "revisions/", {"payload": {"original_title": "X"}}, format="json"
        )
        self.assertEqual(response.status_code, 403)
