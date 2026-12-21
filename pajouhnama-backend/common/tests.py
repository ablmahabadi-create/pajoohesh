from django.test import TestCase
from unittest.mock import patch


class ApiDocumentationTests(TestCase):
    def test_schema_and_swagger_ui_are_available(self):
        schema = self.client.get("/api/schema/")
        self.assertEqual(schema.status_code, 200)
        self.assertIn(b"openapi", schema.content)

        docs = self.client.get("/api/docs/")
        self.assertEqual(docs.status_code, 200)


class HealthAndRequestIdTests(TestCase):
    def test_health_default_reports_database(self):
        response = self.client.get("/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertIn("database", response.json())

    def test_health_deep_reports_redis(self):
        with patch("common.views.HealthView._redis_status", return_value="ok"):
            response = self.client.get("/health/", {"deep": "1"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["redis"], "ok")

    def test_health_returns_503_when_database_fails(self):
        with patch("common.views.connection.cursor", side_effect=RuntimeError("db down")):
            response = self.client.get("/health/")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["status"], "error")

    def test_request_id_header_is_echoed(self):
        response = self.client.get("/api/v1/opportunities/", HTTP_X_REQUEST_ID="req-123")
        self.assertEqual(response["X-Request-ID"], "req-123")
