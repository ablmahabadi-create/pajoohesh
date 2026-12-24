from django.contrib.auth.models import Group, User
from django.test import TestCase
from rest_framework.test import APIClient

from .models import OpportunitySuggestion, RecordSuggestion


class TrackingPrivacyTests(TestCase):
    def test_public_tracking_does_not_expose_internal_review_notes(self):
        suggestion = OpportunitySuggestion.objects.create(title="Test", consent=True, review_notes="Internal only")
        response = self.client.get(f"/api/v1/submissions/{suggestion.tracking_id}/")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("review_notes", response.json())


class RecordSuggestionApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = "/api/v1/submissions/record-suggestions/"

    def _payload(self, **overrides):
        data = {
            "kind": "conference",
            "title": "National Data Conference",
            "url": "https://example.org/conference",
            "description": "An annual national conference on data science and AI.",
            "details": "Deadline: 2027-01-10",
            "evidence_url": "https://example.org/conference/call",
            "submitter_name": "Sara",
            "submitter_email": "sara@example.org",
            "consent": True,
        }
        data.update(overrides)
        return data

    def test_create_each_kind_returns_tracking_id_and_public_status(self):
        for kind in ("research_need", "conference", "source"):
            response = self.client.post(self.url, self._payload(kind=kind), format="json")
            self.assertEqual(response.status_code, 201, response.content)
            body = response.json()
            self.assertTrue(body["tracking_id"])
            self.assertEqual(body["status"], "received")
            status_response = self.client.get(f"/api/v1/submissions/record-suggestions/{body['tracking_id']}/")
            self.assertEqual(status_response.status_code, 200)
            self.assertEqual(status_response.json()["kind"], kind)
            self.assertNotIn("submitter_email", status_response.json())

    def test_validation_requires_consent_title_description_and_public_urls(self):
        bad = self._payload(consent=False)
        self.assertEqual(self.client.post(self.url, bad, format="json").status_code, 400)
        self.assertEqual(self.client.post(self.url, self._payload(title="ab"), format="json").status_code, 400)
        self.assertEqual(self.client.post(self.url, self._payload(description="short"), format="json").status_code, 400)
        for field in ("url", "evidence_url"):
            response = self.client.post(self.url, self._payload(**{field: "javascript:alert(1)"}), format="json")
            self.assertEqual(response.status_code, 400, field)

    def test_tracking_unknown_returns_404(self):
        self.assertEqual(self.client.get("/api/v1/submissions/record-suggestions/NOPE/").status_code, 404)

    def test_editorial_review_requires_reviewer_role(self):
        suggestion = RecordSuggestion.objects.create(
            kind="source", title="Official funding portal", description="Public listing of grants.", consent=True
        )
        list_url = "/api/v1/editorial/record-suggestions/"
        self.assertEqual(self.client.get(list_url).status_code, 401)
        plain = User.objects.create_user(username="plain", password="test-pass-123")
        self.client.force_authenticate(plain)
        self.assertEqual(self.client.get(list_url).status_code, 403)
        reviewer = User.objects.create_user(username="reviewer", password="test-pass-123")
        reviewer.groups.add(Group.objects.get_or_create(name="Reviewer")[0])
        self.client.force_authenticate(reviewer)
        self.assertEqual(self.client.get(list_url).status_code, 200)
        response = self.client.post(f"{list_url}{suggestion.id}/reject/", {"reason": "Not a primary source"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "rejected")
        suggestion.refresh_from_db()
        self.assertEqual(suggestion.review_notes, "Not a primary source")
        self.assertEqual(suggestion.reviewed_by, reviewer)

    def test_generic_correction_request_and_contact_message(self):
        correction = self.client.post(
            "/api/v1/corrections/",
            {
                "report_type": "correction_request",
                "suggested_value": "Please update the deadline shown on the page.",
                "description": "The official page announces a new deadline.",
                "evidence_url": "https://example.org/deadline",
                "submitter_email": "user@example.org",
            },
            format="json",
        )
        self.assertEqual(correction.status_code, 201, correction.content)
        self.assertTrue(correction.json()["tracking_id"])
        contact = self.client.post(
            "/api/v1/contact/",
            {
                "name": "Ali",
                "email": "ali@example.org",
                "subject": "Question about sources",
                "category": "general",
                "message": "How can I suggest a new source?",
                "consent": True,
            },
            format="json",
        )
        self.assertEqual(contact.status_code, 201, contact.content)
        self.assertNotEqual(self.client.post("/api/v1/contact/", {"name": "Ali", "email": "bad", "subject": "x", "message": "hi", "consent": True}, format="json").status_code, 201)

