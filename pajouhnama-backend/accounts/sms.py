"""Pluggable SMS delivery backends for OTP.

Configure ``SMS_BACKEND`` with a dotted path to a backend class. The default
``ConsoleSMSBackend`` only logs the message (development). ``HttpSMSBackend``
posts JSON to an operator-configured gateway URL; credentials come from
environment variables and are never committed.
"""

from __future__ import annotations

import json
import logging
import os
import urllib.error
import urllib.request

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.utils.module_loading import import_string

logger = logging.getLogger(__name__)


class BaseSMSBackend:
    def send(self, phone: str, message: str) -> dict:
        raise NotImplementedError


class ConsoleSMSBackend(BaseSMSBackend):
    """Development backend: logs the SMS instead of sending it."""

    def send(self, phone: str, message: str) -> dict:
        logger.info("SMS to %s: %s", phone, message)
        return {"provider": "console", "delivered": False}


class HttpSMSBackend(BaseSMSBackend):
    """Generic JSON-over-HTTP SMS gateway.

    Environment variables:
    * ``SMS_API_URL`` (required)
    * ``SMS_API_KEY`` (optional)
    * ``SMS_SENDER`` (optional)
    * ``SMS_AUTH_HEADER`` (default ``Authorization``)
    * ``SMS_AUTH_PREFIX`` (default ``Bearer ``)
    * ``SMS_TIMEOUT`` (default 10 seconds)
    """

    def __init__(self):
        self.url = os.getenv("SMS_API_URL", "")
        self.api_key = os.getenv("SMS_API_KEY", "")
        self.sender = os.getenv("SMS_SENDER", "")
        self.auth_header = os.getenv("SMS_AUTH_HEADER", "Authorization")
        self.auth_prefix = os.getenv("SMS_AUTH_PREFIX", "Bearer ")
        self.timeout = int(os.getenv("SMS_TIMEOUT", "10"))

    def send(self, phone: str, message: str) -> dict:
        if not self.url:
            raise ImproperlyConfigured("SMS_API_URL is not configured.")
        if not self.url.startswith(("http://", "https://")):
            raise ImproperlyConfigured("SMS_API_URL must use http or https.")
        payload = {"to": phone, "message": message}
        if self.sender:
            payload["sender"] = self.sender
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if self.api_key:
            headers[self.auth_header] = f"{self.auth_prefix}{self.api_key}"
        request = urllib.request.Request(
            self.url,
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:  # noqa: S310
                body = response.read().decode("utf-8", errors="replace")
                return {"provider": "http", "status": response.status, "body": body[:500]}
        except urllib.error.HTTPError as exc:
            raise RuntimeError(f"SMS gateway returned HTTP {exc.code}.") from exc
        except urllib.error.URLError as exc:
            raise RuntimeError(f"SMS gateway is unreachable: {exc.reason}") from exc


def get_sms_backend() -> BaseSMSBackend:
    path = getattr(settings, "SMS_BACKEND", "accounts.sms.ConsoleSMSBackend")
    backend_class = import_string(path)
    return backend_class()


def send_sms(phone: str, message: str) -> dict:
    return get_sms_backend().send(phone, message)
