"""URL validation helpers (spec §22.1 SSRF protection)."""

from __future__ import annotations

import ipaddress
from urllib.parse import urlparse

from django.core.exceptions import ValidationError

ALLOWED_SCHEMES = {"http", "https"}


def _is_private_host(host: str) -> bool:
    host = (host or "").strip().lower().strip("[]")
    if not host:
        return True
    if host in {"localhost", "localhost.localdomain"} or host.endswith(".localhost"):
        return True
    if host.endswith(".local") or host.endswith(".internal"):
        return True
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return False
    return (
        address.is_private
        or address.is_loopback
        or address.is_link_local
        or address.is_multicast
        or address.is_reserved
        or address.is_unspecified
    )


def validate_public_url(value: str) -> str:
    """Reject non-http(s) schemes and localhost/private-network hosts."""
    if not value:
        return value
    parsed = urlparse(str(value))
    if parsed.scheme.lower() not in ALLOWED_SCHEMES:
        raise ValidationError("Only http and https URLs are allowed.")
    if not parsed.hostname or _is_private_host(parsed.hostname):
        raise ValidationError("URLs pointing to localhost or private networks are not allowed.")
    return value


def validate_public_url_list(values) -> list:
    if not values:
        return values
    return [validate_public_url(item) for item in values]
