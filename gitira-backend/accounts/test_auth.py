from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.test import override_settings
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient
from django.test import TestCase

from .models import UserProfile

User = get_user_model()
PASSWORD = "Str0ng-Passw0rd!x"


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user)
    return client


class JWTSessionTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alice", email="alice@example.org", password=PASSWORD)
        UserProfile.objects.create(user=self.user)
        self.client = APIClient()

    def _login(self):
        response = self.client.post(
            "/api/v1/auth/login/", {"username": "alice", "password": PASSWORD}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        return response.data

    def _auth(self, access):
        return {"HTTP_AUTHORIZATION": f"Bearer {access}"}

    def test_login_and_refresh_rotate_tokens(self):
        data = self._login()
        self.assertIn("access", data)
        self.assertIn("refresh", data)
        refreshed = self.client.post("/api/v1/auth/refresh/", {"refresh": data["refresh"]}, format="json")
        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("access", refreshed.data)
        self.assertIn("refresh", refreshed.data)
        self.assertNotEqual(refreshed.data["refresh"], data["refresh"])
        # The rotated-out refresh token is blacklisted.
        replay = self.client.post("/api/v1/auth/refresh/", {"refresh": data["refresh"]}, format="json")
        self.assertEqual(replay.status_code, 401)

    def test_active_sessions_list_and_revoke(self):
        data = self._login()
        client = APIClient()
        sessions = client.get("/api/v1/auth/sessions/", **self._auth(data["access"]))
        self.assertEqual(sessions.status_code, 200)
        self.assertEqual(sessions.data["count"], 1)
        jti = sessions.data["results"][0]["id"]
        revoke = client.delete(f"/api/v1/auth/sessions/{jti}/", **self._auth(data["access"]))
        self.assertEqual(revoke.status_code, 200)
        refresh = client.post("/api/v1/auth/refresh/", {"refresh": data["refresh"]}, format="json")
        self.assertEqual(refresh.status_code, 401)

    def test_logout_all_invalidates_access_and_refresh_tokens(self):
        data = self._login()
        client = APIClient()
        response = client.post("/api/v1/auth/logout-all/", {}, **self._auth(data["access"]))
        self.assertEqual(response.status_code, 200)
        # Access token is rejected immediately via token versioning.
        me = client.get("/api/v1/auth/me/", **self._auth(data["access"]))
        self.assertEqual(me.status_code, 401)
        refresh = client.post("/api/v1/auth/refresh/", {"refresh": data["refresh"]}, format="json")
        self.assertEqual(refresh.status_code, 401)

    def test_change_password_revokes_old_tokens(self):
        data = self._login()
        client = APIClient()
        wrong = client.post(
            "/api/v1/auth/change-password/",
            {"current_password": "wrong", "new_password": "An0ther-Str0ng!pw"},
            format="json",
            **self._auth(data["access"]),
        )
        self.assertEqual(wrong.status_code, 400)
        ok = client.post(
            "/api/v1/auth/change-password/",
            {"current_password": PASSWORD, "new_password": "An0ther-Str0ng!pw"},
            format="json",
            **self._auth(data["access"]),
        )
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(client.get("/api/v1/auth/me/", **self._auth(data["access"])).status_code, 401)
        self.assertEqual(
            client.post("/api/v1/auth/refresh/", {"refresh": data["refresh"]}, format="json").status_code, 401
        )
        login = client.post(
            "/api/v1/auth/login/", {"username": "alice", "password": "An0ther-Str0ng!pw"}, format="json"
        )
        self.assertEqual(login.status_code, 200)

    def test_delete_account_requires_password_and_confirm(self):
        data = self._login()
        client = APIClient()
        bad = client.post(
            "/api/v1/auth/delete-account/",
            {"password": PASSWORD, "confirm": False},
            format="json",
            **self._auth(data["access"]),
        )
        self.assertEqual(bad.status_code, 400)
        ok = client.post(
            "/api/v1/auth/delete-account/",
            {"password": PASSWORD, "confirm": True},
            format="json",
            **self._auth(data["access"]),
        )
        self.assertEqual(ok.status_code, 200)
        self.assertFalse(User.objects.filter(username="alice").exists())

    def test_verify_email_and_resend(self):
        uid = urlsafe_base64_encode(force_bytes(self.user.pk))
        token = default_token_generator.make_token(self.user)
        response = APIClient().get("/api/v1/auth/verify-email/", {"uid": uid, "token": token})
        self.assertEqual(response.status_code, 200)
        self.user.profile.refresh_from_db()
        self.assertIsNotNone(self.user.profile.email_verified_at)
        client = _client_for(self.user)
        resend = client.post("/api/v1/auth/verify-email/resend/", {}, format="json")
        self.assertEqual(resend.status_code, 200)
        self.assertIn("already verified", resend.data["detail"])

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_registration_sends_verification_email(self):
        response = APIClient().post(
            "/api/v1/auth/register/",
            {
                "username": "newuser",
                "email": "newuser@example.org",
                "password": "Str0ng-Passw0rd!x",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("verify-email", mail.outbox[0].body)
        self.assertEqual(mail.outbox[0].to, ["newuser@example.org"])


class AdminUserManagementTests(TestCase):
    def setUp(self):
        self.super_admin = User.objects.create_superuser(username="root", password=PASSWORD)
        self.super_admin.groups.add(Group.objects.get_or_create(name="Super Admin")[0])
        self.admin = User.objects.create_user(username="admin", password=PASSWORD)
        self.admin.groups.add(Group.objects.get(name="Super Admin"))
        self.admin.groups.remove(Group.objects.get(name="Super Admin"))
        self.admin.groups.add(Group.objects.get_or_create(name="Admin")[0])
        self.target = User.objects.create_user(username="bob", password=PASSWORD)
        self.plain = User.objects.create_user(username="plain", password=PASSWORD)

    def test_plain_user_forbidden(self):
        client = _client_for(self.plain)
        self.assertEqual(client.get("/api/v1/admin/users/").status_code, 403)

    def test_admin_can_list_and_deactivate_super_admin_can_set_roles(self):
        client = _client_for(self.admin)
        listing = client.get("/api/v1/admin/users/")
        self.assertEqual(listing.status_code, 200)
        deactivate = client.post(f"/api/v1/admin/users/{self.target.pk}/deactivate/", {}, format="json")
        self.assertEqual(deactivate.status_code, 200)
        self.target.refresh_from_db()
        self.assertFalse(self.target.is_active)
        roles = _client_for(self.super_admin).post(
            f"/api/v1/admin/users/{self.target.pk}/roles/", {"roles": ["Editor"]}, format="json"
        )
        self.assertEqual(roles.status_code, 200)
        self.assertIn("Editor", roles.data["roles"])

    def test_admin_cannot_grant_privileged_roles(self):
        client = _client_for(self.admin)
        response = client.post(
            f"/api/v1/admin/users/{self.target.pk}/roles/", {"roles": ["Super Admin"]}, format="json"
        )
        self.assertEqual(response.status_code, 403)

    def test_super_admin_can_grant_privileged_roles(self):
        client = _client_for(self.super_admin)
        response = client.post(
            f"/api/v1/admin/users/{self.target.pk}/roles/", {"roles": ["Admin"]}, format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("Admin", response.data["roles"])

    def test_admin_cannot_modify_self_or_superuser(self):
        client = _client_for(self.admin)
        self.assertEqual(
            client.post(f"/api/v1/admin/users/{self.admin.pk}/deactivate/", {}, format="json").status_code, 403
        )
        self.assertEqual(
            client.post(f"/api/v1/admin/users/{self.super_admin.pk}/deactivate/", {}, format="json").status_code,
            403,
        )
