from django.conf import settings
from django.core.cache import cache
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import override_settings
from django.urls import resolve, reverse
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class RuntimeRoleIntegrationTests(APITestCase):
    def setUp(self):
        users = get_user_model()
        self.root = users.objects.create_superuser(username="runtime-root", password="test-only-password")
        self.subject = users.objects.create_user(username="runtime-subject")
        self.root_token = str(RefreshToken.for_user(self.root).access_token)
        self.subject_token = str(RefreshToken.for_user(self.subject).access_token)

    def authenticate(self, token):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_real_url_resolution_for_role_and_existing_modules(self):
        self.assertEqual(settings.ROOT_URLCONF, "config.urls")
        paths = {
            "/health/": "health", "/admin/": "index", "/api/v1/admin/roles/": "admin-role-list",
            "/api/v1/admin/roles/123/": "admin-role-detail", "/api/v1/admin/roles/123/members/": "admin-role-members",
            "/api/v1/admin/roles/123/members-search/": "admin-role-members-search",
            "/api/v1/admin/roles/123/eligible-members/": "admin-role-eligible-members",
            "/api/v1/admin/roles/123/membership/": "admin-role-membership",
            "/api/v1/admin/roles/123/duplicate/": "admin-role-duplicate",
            "/api/v1/admin/roles/123/capabilities/": "admin-role-capabilities",
            "/api/v1/admin/roles/123/permissions/": "admin-role-permissions",
            "/api/v1/admin/roles/permission-catalog/": "admin-role-permission-catalog",
            "/api/v1/admin/roles/effective/": "admin-role-effective",
            "/api/v1/auth/me/": "auth-me", "/api/v1/admin/users/": "admin-user-list",
            "/api/v1/admin/dashboard/analytics/": "admin-dashboard-analytics",
            "/api/v1/opportunities/": "opportunity-list", "/api/v1/conferences/": "conference-list",
            "/api/v1/needs/": "research-need-list", "/api/v1/organizations/": "organization-list",
            "/api/v1/editorial/audit-logs/": "audit-log-list",
        }
        for path, name in paths.items():
            with self.subTest(path=path):
                self.assertEqual(resolve(path).url_name, name)
        self.assertEqual(reverse("admin-role-members", args=[123]), "/api/v1/admin/roles/123/members/")

    def test_real_jwt_grant_revoke_and_version_conflict(self):
        self.authenticate(self.subject_token)
        self.assertEqual(self.client.get("/api/v1/admin/roles/").status_code, 403)
        self.authenticate(self.root_token)
        response = self.client.post("/api/v1/admin/roles/", {"name": "Runtime test"}, format="json")
        self.assertEqual(response.status_code, 201)
        role_id = response.data["id"]
        base = f"/api/v1/admin/roles/{role_id}/"
        self.assertEqual(self.client.post(base + "membership/", {"user_id": self.subject.pk, "operation": "assign", "version": 1}, format="json").status_code, 200)
        self.assertEqual(self.client.put(base + "permissions/", {"permissions": ["gitira_list_roles"], "version": 2}, format="json").status_code, 200)
        self.authenticate(self.subject_token)
        response = self.client.get("/api/v1/admin/roles/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("results", response.data)
        self.authenticate(self.root_token)
        stale = self.client.put(base + "permissions/", {"permissions": [], "version": 2}, format="json")
        self.assertEqual(stale.status_code, 409)
        self.assertEqual(stale.data["error"]["code"], "CONFLICT")
        self.assertEqual(self.client.put(base + "permissions/", {"permissions": [], "version": 3}, format="json").status_code, 200)
        self.authenticate(self.subject_token)
        self.assertEqual(self.client.get("/api/v1/admin/roles/").status_code, 403)

    def test_dashboard_requires_admin_and_returns_real_counts(self):
        path = "/api/v1/admin/dashboard/analytics/"
        self.assertEqual(self.client.get(path).status_code, 401)
        self.authenticate(self.subject_token)
        self.assertEqual(self.client.get(path).status_code, 403)
        self.authenticate(self.root_token)
        response = self.client.get(path)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["users"]["total"], get_user_model().objects.count())

    def test_runtime_auth_pagination_blacklist_throttling_and_cors_settings(self):
        self.assertEqual(settings.ROOT_URLCONF, "config.urls")
        self.assertIn("rest_framework_simplejwt.token_blacklist", settings.INSTALLED_APPS)
        self.assertIn("corsheaders.middleware.CorsMiddleware", settings.MIDDLEWARE)
        self.assertFalse(settings.CORS_ALLOW_ALL_ORIGINS)
        self.assertEqual(settings.REST_FRAMEWORK["EXCEPTION_HANDLER"], "common.exceptions.api_exception_handler")
        self.assertTrue(settings.REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"])
        response = self.client.get("/api/v1/admin/roles/")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.data["error"]["code"], "AUTHENTICATION_REQUIRED")

    def test_existing_module_http_routes(self):
        expected = {
            "/health/": (200,), "/admin/": (302,), "/api/v1/auth/me/": (401,),
            "/api/v1/admin/users/": (401,), "/api/v1/admin/dashboard/analytics/": (401,),
            "/api/v1/opportunities/": (200,), "/api/v1/conferences/": (200,),
            "/api/v1/needs/": (200,), "/api/v1/organizations/": (200,),
            "/api/v1/editorial/audit-logs/": (401,),
        }
        for path, statuses in expected.items():
            with self.subTest(path=path):
                self.assertIn(self.client.get(path).status_code, statuses)

    def test_refresh_token_blacklist_is_enforced(self):
        refresh = RefreshToken.for_user(self.subject)
        self.authenticate(str(refresh.access_token))
        response = self.client.post("/api/v1/auth/logout/", {"refresh": str(refresh)}, format="json")
        self.assertEqual(response.status_code, 200)
        self.client.credentials()
        response = self.client.post("/api/v1/auth/refresh/", {"refresh": str(refresh)}, format="json")
        self.assertEqual(response.status_code, 401)

    def test_login_rate_limit_is_enforced(self):
        address = "198.51.100.42"
        key = f"throttle_auth_{address}"
        cache.delete(key)
        try:
            for _ in range(20):
                response = self.client.post("/api/v1/auth/login/", {}, format="json", REMOTE_ADDR=address)
                self.assertEqual(response.status_code, 400)
            response = self.client.post("/api/v1/auth/login/", {}, format="json", REMOTE_ADDR=address)
            self.assertEqual(response.status_code, 429)
        finally:
            cache.delete(key)

    @override_settings(CORS_ALLOWED_ORIGINS=["https://admin.example.test"])
    def test_cors_preflight_is_origin_restricted(self):
        headers = {"HTTP_ACCESS_CONTROL_REQUEST_METHOD": "GET"}
        allowed = self.client.options("/api/v1/admin/roles/", HTTP_ORIGIN="https://admin.example.test", **headers)
        denied = self.client.options("/api/v1/admin/roles/", HTTP_ORIGIN="https://other.example.test", **headers)
        self.assertEqual(allowed.get("Access-Control-Allow-Origin"), "https://admin.example.test")
        self.assertIsNone(denied.get("Access-Control-Allow-Origin"))
