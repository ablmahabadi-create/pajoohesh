"""Security tests required by spec §31.4."""

from uuid import uuid4

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from common.validators import validate_public_url
from django.core.exceptions import ValidationError
from opportunities.models import Opportunity
from workspace.models import Folder, Notification, PersonalNote, SavedSearch


class SecurityTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(username="alice", password="StrongPass123!")
        self.other = get_user_model().objects.create_user(username="bob", password="StrongPass123!")
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.other_client = APIClient()
        self.other_client.force_authenticate(self.other)

    def test_user_cannot_read_another_users_note(self):
        note = PersonalNote.objects.create(user=self.other, title="Secret")
        self.assertEqual(self.client.get(f"/api/v1/me/notes/{note.pk}/").status_code, 404)

    def test_user_cannot_update_or_delete_another_users_note(self):
        note = PersonalNote.objects.create(user=self.other, title="Secret")
        self.assertEqual(
            self.client.patch(f"/api/v1/me/notes/{note.pk}/", {"title": "Hacked"}, format="json").status_code,
            404,
        )
        self.assertEqual(self.client.delete(f"/api/v1/me/notes/{note.pk}/").status_code, 404)
        note.refresh_from_db()
        self.assertEqual(note.title, "Secret")

    def test_list_endpoints_only_return_own_records(self):
        PersonalNote.objects.create(user=self.other, title="Bob note")
        Folder.objects.create(user=self.other, name="Bob folder")
        SavedSearch.objects.create(user=self.other, name="Bob search")
        Notification.objects.create(
            user=self.other, title="Bob alert", event_type="new_opportunity", deduplication_key="k1"
        )
        self.assertEqual(self.client.get("/api/v1/me/notes/").data["count"], 0)
        self.assertEqual(self.client.get("/api/v1/me/folders/").data["count"], 0)
        self.assertEqual(self.client.get("/api/v1/me/saved-searches/").data["count"], 0)
        self.assertEqual(self.client.get("/api/v1/me/notifications/").data["count"], 0)

    def test_user_id_in_request_body_is_ignored(self):
        response = self.client.post(
            "/api/v1/me/notes/", {"title": "Mine", "user": self.other.pk}, format="json"
        )
        self.assertEqual(response.status_code, 201)
        note = PersonalNote.objects.get(title="Mine")
        self.assertEqual(note.user_id, self.user.pk)

    def test_anonymous_cannot_access_private_workspace(self):
        anonymous = APIClient()
        self.assertEqual(anonymous.get("/api/v1/me/notes/").status_code, 401)
        self.assertEqual(anonymous.post("/api/v1/me/notes/", {"title": "x"}, format="json").status_code, 401)
        self.assertEqual(anonymous.get("/api/v1/me/export/").status_code, 401)

    def test_non_editor_cannot_access_editorial_endpoints(self):
        self.assertEqual(self.client.get("/api/v1/editorial/opportunities/").status_code, 403)
        self.assertEqual(self.client.get("/api/v1/editorial/submissions/").status_code, 403)
        anonymous = APIClient()
        self.assertEqual(anonymous.get("/api/v1/editorial/opportunities/").status_code, 401)

    def test_editor_role_can_access_editorial_endpoints(self):
        group, _ = Group.objects.get_or_create(name="Editor")
        self.user.groups.add(group)
        self.assertEqual(self.client.get("/api/v1/editorial/opportunities/").status_code, 200)

    def test_sql_injection_in_search_is_safe(self):
        Opportunity.objects.create(
            slug="visible", internal_id="visible", original_title="Visible grant",
            opportunity_type="open_grant", publication_status="published",
        )
        response = self.client.get("/api/v1/search/", {"q": "' OR 1=1 --"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)

    def test_unknown_ordering_field_is_not_injected(self):
        Opportunity.objects.create(
            slug="ordered", internal_id="ordered", original_title="Ordered grant",
            opportunity_type="open_grant", publication_status="published",
        )
        response = self.client.get("/api/v1/opportunities/", {"ordering": "password"})
        self.assertEqual(response.status_code, 200)

    def test_ssrf_urls_are_rejected(self):
        for url in ("http://127.0.0.1/admin", "http://localhost:8000", "file:///etc/passwd",
                    "http://10.0.0.1/", "http://169.254.169.254/latest/meta-data"):
            with self.assertRaises(ValidationError):
                validate_public_url(url)
        self.assertEqual(validate_public_url("https://example.org/call"), "https://example.org/call")

    def test_suggestion_rejects_private_urls(self):
        response = self.client.post(
            "/api/v1/submissions/opportunity-suggestions/",
            {"title": "Bad URL", "consent": True, "official_url": "http://127.0.0.1/admin"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        good = self.client.post(
            "/api/v1/submissions/opportunity-suggestions/",
            {"title": "Good URL", "consent": True, "official_url": "https://example.org/call"},
            format="json",
        )
        self.assertEqual(good.status_code, 201)

    def test_correction_rejects_private_evidence_url(self):
        opportunity = Opportunity.objects.create(
            slug="corr", internal_id="corr", original_title="Corr",
            opportunity_type="open_grant", publication_status="published",
        )
        response = self.client.post(
            "/api/v1/corrections/",
            {
                "opportunity": str(opportunity.pk),
                "report_type": "wrong_title",
                "evidence_url": "http://192.168.1.10/secret",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_error_response_has_unified_shape_without_internal_details(self):
        response = self.client.get(f"/api/v1/me/notes/{uuid4()}/")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["error"]["code"], "NOT_FOUND")
        self.assertIn("request_id", response.data["error"])
        self.assertNotIn("traceback", str(response.data).lower())

    def test_auth_endpoint_is_rate_limited(self):
        from unittest.mock import patch

        from common.throttling import AuthScopedThrottle

        cache.clear()
        with patch.object(AuthScopedThrottle, "THROTTLE_RATES", {"auth": "1/hour"}):
            client = APIClient()
            first = client.post("/api/v1/auth/login/", {"username": "alice", "password": "wrong"}, format="json")
            second = client.post("/api/v1/auth/login/", {"username": "alice", "password": "wrong"}, format="json")
        self.assertNotEqual(first.status_code, 429)
        self.assertEqual(second.status_code, 429)
