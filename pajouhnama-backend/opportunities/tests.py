from django.test import TestCase
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework.test import APIClient
from unittest.mock import patch

from .models import Opportunity
from .dates import derive_acceptance_status
from .services import apply_status_change
from common.choices import AcceptanceStatus


class PublicInputValidationTests(TestCase):
    def test_unannounced_deadline_does_not_imply_upcoming(self):
        opportunity = Opportunity(slug="undated", internal_id="undated", original_title="Unknown deadline", opportunity_type="open_grant")
        self.assertEqual(derive_acceptance_status(opportunity), "unknown")

    def test_facets_reject_invalid_filters(self):
        response = self.client.get("/api/v1/opportunities/facets/", {"collection_type": "invalid"})
        self.assertEqual(response.status_code, 400)

    def test_eligibility_rejects_invalid_input(self):
        for payload in ({"opportunity_id": "not-a-uuid"}, {"opportunity_id": "f74f0e9f-2436-4099-ab5b-a56abb9f94ad", "user_context": []}):
            response = self.client.post("/api/v1/eligibility/check/", payload, content_type="application/json")
            self.assertEqual(response.status_code, 400)


class EditorialReviewTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(username="editor")
        user.groups.add(Group.objects.create(name="Editor"))
        self.client = APIClient()
        self.client.force_authenticate(user)
        self.opportunity = Opportunity.objects.create(slug="editorial", internal_id="editorial", original_title="Test", opportunity_type="open_grant")
        self.path = f"/api/v1/editorial/opportunities/{self.opportunity.pk}/"

    def test_publication_and_review_fields_cannot_be_set_directly(self):
        response = self.client.patch(self.path, {"publication_status": "published", "review_status": "approved"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.publication_status, "draft")
        self.assertEqual(self.opportunity.review_status, "")
        self.assertEqual(self.client.post(self.path + "publish/", {}, format="json").status_code, 400)

    def test_review_required_before_publication(self):
        self.assertEqual(self.client.post(self.path + "review/", {"review_status": "rejected"}, format="json").status_code, 200)
        self.assertEqual(self.client.post(self.path + "publish/", {}, format="json").status_code, 400)
        self.assertEqual(self.client.post(self.path + "review/", {"review_status": "approved"}, format="json").status_code, 200)
        self.assertEqual(self.client.post(self.path + "publish/", {}, format="json").status_code, 200)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.publication_status, "published")

    def test_edit_invalidates_review_and_published_record_is_protected(self):
        self.client.post(self.path + "review/", {"review_status": "approved"}, format="json")
        self.assertEqual(self.client.patch(self.path, {"original_title": "Changed"}, format="json").status_code, 200)
        self.assertEqual(self.client.post(self.path + "publish/", {}, format="json").status_code, 400)
        self.client.post(self.path + "review/", {"review_status": "approved"}, format="json")
        self.client.post(self.path + "publish/", {}, format="json")
        self.assertEqual(self.client.patch(self.path, {"original_title": "Unreviewed"}, format="json").status_code, 400)

    def test_status_change_rolls_back_when_audit_fails(self):
        original = self.opportunity.acceptance_status
        with patch("opportunities.services._audit", side_effect=RuntimeError("audit unavailable")):
            with self.assertRaises(RuntimeError):
                apply_status_change(self.opportunity, AcceptanceStatus.CANCELLED)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.acceptance_status, original)
        self.assertFalse(self.opportunity.is_cancelled)
        self.assertFalse(self.opportunity.change_events.exists())


class OptimisticConcurrencyTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(username="concurrency-editor")
        user.groups.add(Group.objects.create(name="Editor"))
        self.client = APIClient()
        self.client.force_authenticate(user)
        self.opportunity = Opportunity.objects.create(
            slug="concurrent", internal_id="concurrent", original_title="Original",
            opportunity_type="open_grant",
        )
        self.path = f"/api/v1/editorial/opportunities/{self.opportunity.pk}/"

    def test_matching_if_match_version_updates_and_increments(self):
        response = self.client.patch(
            self.path, {"original_title": "Updated"}, format="json", HTTP_IF_MATCH='"1"'
        )
        self.assertEqual(response.status_code, 200)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.original_title, "Updated")
        self.assertEqual(self.opportunity.version, 2)

    def test_stale_if_match_version_returns_conflict_and_does_not_write(self):
        self.client.patch(self.path, {"original_title": "First"}, format="json", HTTP_IF_MATCH="1")
        response = self.client.patch(
            self.path, {"original_title": "Second"}, format="json", HTTP_IF_MATCH="1"
        )
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.data["error"]["code"], "CONFLICT")
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.original_title, "First")
        self.assertEqual(self.opportunity.version, 2)

    def test_version_in_body_is_also_checked(self):
        response = self.client.patch(
            self.path, {"original_title": "Body version", "version": 99}, format="json"
        )
        self.assertEqual(response.status_code, 409)
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.original_title, "Original")

    def test_publish_increments_version(self):
        self.client.post(self.path + "review/", {"review_status": "approved"}, format="json")
        self.opportunity.refresh_from_db()
        version_after_review = self.opportunity.version
        self.client.post(self.path + "publish/", {}, format="json")
        self.opportunity.refresh_from_db()
        self.assertEqual(self.opportunity.version, version_after_review + 1)
