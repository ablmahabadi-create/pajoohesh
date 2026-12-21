import json
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from .models import OTPCode, UserProfile
from .sms import HttpSMSBackend, send_sms

User = get_user_model()
CODE = "123456"


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class EmailOTPTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            username="alice", email="alice@example.org", password="Str0ng-Passw0rd!x"
        )
        UserProfile.objects.create(user=self.user)
        self.client = APIClient()

    @patch("accounts.otp.generate_otp_code", return_value=CODE)
    def test_request_and_verify_login_issues_tokens(self, _gen):
        response = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "email", "purpose": "login", "identifier": "alice@example.org"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn(CODE, mail.outbox[0].body)
        otp = OTPCode.objects.get(user=self.user)
        self.assertNotEqual(otp.code_hash, CODE)
        self.assertNotIn(CODE, otp.code_hash)

        verify = self.client.post(
            "/api/v1/auth/otp/verify/",
            {
                "channel": "email",
                "purpose": "login",
                "identifier": "alice@example.org",
                "code": CODE,
            },
            format="json",
        )
        self.assertEqual(verify.status_code, 200)
        self.assertIn("access", verify.data)
        self.assertIn("refresh", verify.data)
        self.assertEqual(verify.data["user"]["username"], "alice")
        self.user.profile.refresh_from_db()
        self.assertIsNotNone(self.user.profile.email_verified_at)

        me = APIClient().get(
            "/api/v1/auth/me/", HTTP_AUTHORIZATION=f"Bearer {verify.data['access']}"
        )
        self.assertEqual(me.status_code, 200)

        reuse = self.client.post(
            "/api/v1/auth/otp/verify/",
            {
                "channel": "email",
                "purpose": "login",
                "identifier": "alice@example.org",
                "code": CODE,
            },
            format="json",
        )
        self.assertEqual(reuse.status_code, 400)

    @patch("accounts.otp.generate_otp_code", return_value=CODE)
    def test_wrong_code_attempts_then_lock(self, _gen):
        self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "email", "purpose": "login", "identifier": "alice@example.org"},
            format="json",
        )
        for _ in range(5):
            response = self.client.post(
                "/api/v1/auth/otp/verify/",
                {
                    "channel": "email",
                    "purpose": "login",
                    "identifier": "alice@example.org",
                    "code": "000000",
                },
                format="json",
            )
            self.assertEqual(response.status_code, 400)
        locked = self.client.post(
            "/api/v1/auth/otp/verify/",
            {
                "channel": "email",
                "purpose": "login",
                "identifier": "alice@example.org",
                "code": CODE,
            },
            format="json",
        )
        self.assertEqual(locked.status_code, 429)
        self.assertEqual(locked.data["code"], "otp_locked")

    @patch("accounts.otp.generate_otp_code", return_value=CODE)
    def test_expired_code_rejected(self, _gen):
        self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "email", "purpose": "login", "identifier": "alice@example.org"},
            format="json",
        )
        OTPCode.objects.filter(user=self.user).update(expires_at=timezone.now() - timedelta(seconds=1))
        response = self.client.post(
            "/api/v1/auth/otp/verify/",
            {
                "channel": "email",
                "purpose": "login",
                "identifier": "alice@example.org",
                "code": CODE,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["code"], "otp_expired")

    @patch("accounts.otp.generate_otp_code", return_value=CODE)
    def test_resend_cooldown(self, _gen):
        payload = {"channel": "email", "purpose": "login", "identifier": "alice@example.org"}
        self.assertEqual(self.client.post("/api/v1/auth/otp/request/", payload, format="json").status_code, 200)
        second = self.client.post("/api/v1/auth/otp/request/", payload, format="json")
        self.assertEqual(second.status_code, 429)
        self.assertIn("retry_after", second.data)

    def test_unknown_email_login_is_generic(self):
        response = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "email", "purpose": "login", "identifier": "nobody@example.org"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("If the account exists", response.data["detail"])
        self.assertEqual(OTPCode.objects.count(), 0)


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class SMSOTPTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            username="bob", email="bob@example.org", password="Str0ng-Passw0rd!x"
        )
        UserProfile.objects.create(user=self.user, phone_number="+989121234567")
        self.client = APIClient()

    @patch("accounts.otp.generate_otp_code", return_value="654321")
    @patch("accounts.otp.send_sms", return_value={"provider": "test", "delivered": True})
    def test_sms_request_and_login(self, mock_send, _gen):
        response = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "sms", "purpose": "login", "identifier": "+989121234567"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        mock_send.assert_called_once()
        phone, message = mock_send.call_args.args
        self.assertEqual(phone, "+989121234567")
        self.assertIn("654321", message)

        verify = self.client.post(
            "/api/v1/auth/otp/verify/",
            {
                "channel": "sms",
                "purpose": "login",
                "identifier": "+989121234567",
                "code": "654321",
            },
            format="json",
        )
        self.assertEqual(verify.status_code, 200)
        self.assertIn("access", verify.data)
        self.user.profile.refresh_from_db()
        self.assertIsNotNone(self.user.profile.phone_verified_at)

    @patch("accounts.otp.generate_otp_code", return_value="654321")
    @patch("accounts.otp.send_sms", return_value={"provider": "test", "delivered": True})
    def test_authenticated_phone_verification(self, mock_send, _gen):
        self.client.force_authenticate(self.user)
        request = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "sms", "purpose": "verify_phone"},
            format="json",
        )
        self.assertEqual(request.status_code, 200)
        verify = self.client.post(
            "/api/v1/auth/otp/verify/",
            {"channel": "sms", "purpose": "verify_phone", "code": "654321"},
            format="json",
        )
        self.assertEqual(verify.status_code, 200)
        self.assertNotIn("access", verify.data)
        self.user.profile.refresh_from_db()
        self.assertIsNotNone(self.user.profile.phone_verified_at)

    def test_sms_without_phone_is_rejected(self):
        self.user.profile.phone_number = ""
        self.user.profile.save(update_fields=["phone_number"])
        self.client.force_authenticate(self.user)
        response = self.client.post(
            "/api/v1/auth/otp/request/",
            {"channel": "sms", "purpose": "verify_phone"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)


class HttpSMSBackendTests(TestCase):
    def test_missing_url_raises(self):
        with patch.dict("os.environ", {"SMS_API_URL": ""}, clear=False):
            with self.assertRaises(Exception):
                HttpSMSBackend().send("+989121234567", "hello")

    def test_http_backend_posts_json_with_auth_header(self):
        captured = {}

        class FakeResponse:
            status = 200

            def read(self):
                return b'{"ok": true}'

            def __enter__(self):
                return self

            def __exit__(self, *exc):
                return False

        def fake_urlopen(request, timeout=10):
            captured["url"] = request.full_url
            captured["headers"] = dict(request.header_items())
            captured["body"] = json.loads(request.data.decode("utf-8"))
            captured["timeout"] = timeout
            return FakeResponse()

        env = {
            "SMS_API_URL": "https://sms.example.org/send",
            "SMS_API_KEY": "secret-key",
            "SMS_SENDER": "PajouhNama",
            "SMS_TIMEOUT": "5",
        }
        with override_settings(SMS_BACKEND="accounts.sms.HttpSMSBackend"), patch.dict(
            "os.environ", env, clear=False
        ), patch("accounts.sms.urllib.request.urlopen", side_effect=fake_urlopen):
            result = send_sms("+989121234567", "code 123456")
        self.assertEqual(result["provider"], "http")
        self.assertEqual(captured["url"], "https://sms.example.org/send")
        self.assertEqual(captured["body"]["to"], "+989121234567")
        self.assertEqual(captured["body"]["message"], "code 123456")
        self.assertEqual(captured["body"]["sender"], "PajouhNama")
        self.assertEqual(captured["timeout"], 5)
        self.assertIn("Bearer secret-key", captured["headers"].get("Authorization", ""))
