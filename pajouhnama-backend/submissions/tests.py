from django.test import TestCase
from .models import OpportunitySuggestion


class TrackingPrivacyTests(TestCase):
    def test_public_tracking_does_not_expose_internal_review_notes(self):
        suggestion = OpportunitySuggestion.objects.create(title="Test", consent=True, review_notes="Internal only")
        response = self.client.get(f"/api/v1/submissions/{suggestion.tracking_id}/")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("review_notes", response.json())
