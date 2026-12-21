"""OTP generation, delivery and verification for email/SMS authentication."""

from __future__ import annotations

import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone

from .models import OTPCode, UserProfile
from .sms import send_sms


class OTPError(Exception):
    """Base OTP error with a machine-readable code."""

    code = "otp_error"

    def __init__(self, message: str, code: str | None = None, **extra):
        super().__init__(message)
        if code:
            self.code = code
        self.extra = extra


class OTPCooldown(OTPError):
    code = "otp_cooldown"

    def __init__(self, retry_after: int):
        super().__init__("Please wait before requesting another code.", retry_after=retry_after)
        self.retry_after = retry_after


def generate_otp_code() -> str:
    length = max(4, int(getattr(settings, "OTP_LENGTH", 6)))
    return "".join(str(secrets.randbelow(10)) for _ in range(length))


def issue_tokens(user) -> dict:
    """Issue JWT access/refresh tokens with the same claims as password login."""
    from rest_framework_simplejwt.tokens import RefreshToken

    refresh = RefreshToken.for_user(user)
    profile, _ = UserProfile.objects.get_or_create(user=user)
    refresh["username"] = user.get_username()
    refresh["user_id"] = user.id
    refresh["tv"] = profile.token_version
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def _deliver(channel: str, destination: str, code: str, purpose: str) -> dict:
    ttl_minutes = max(1, int(getattr(settings, "OTP_TTL_SECONDS", 300)) // 60)
    message = (
        f"Your PajouhNama verification code is {code}. "
        f"It expires in {ttl_minutes} minute(s)."
    )
    if channel == OTPCode.CHANNEL_EMAIL:
        send_mail(
            subject="PajouhNama — your verification code",
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[destination],
            fail_silently=False,
        )
        return {"channel": "email", "sent": True}
    if channel == OTPCode.CHANNEL_SMS:
        result = send_sms(destination, message)
        return {"channel": "sms", "sent": True, "provider": result.get("provider", "unknown")}
    raise OTPError("Unsupported OTP channel.", code="invalid_channel")


def request_otp(user, channel: str, purpose: str, destination: str) -> tuple[OTPCode, dict]:
    """Create and deliver a new OTP, enforcing cooldown and single active code."""
    if channel not in {OTPCode.CHANNEL_EMAIL, OTPCode.CHANNEL_SMS}:
        raise OTPError("Unsupported OTP channel.", code="invalid_channel")
    if purpose not in dict(OTPCode.PURPOSE_CHOICES):
        raise OTPError("Unsupported OTP purpose.", code="invalid_purpose")
    if not destination:
        raise OTPError("A destination is required.", code="missing_destination")

    now = timezone.now()
    cooldown = int(getattr(settings, "OTP_RESEND_COOLDOWN_SECONDS", 60))
    latest = (
        OTPCode.objects.filter(user=user, channel=channel, purpose=purpose)
        .order_by("-created_at")
        .first()
    )
    if latest and cooldown > 0:
        elapsed = (now - latest.created_at).total_seconds()
        if elapsed < cooldown:
            raise OTPCooldown(int(cooldown - elapsed) + 1)

    code = generate_otp_code()
    ttl = int(getattr(settings, "OTP_TTL_SECONDS", 300))
    max_attempts = int(getattr(settings, "OTP_MAX_ATTEMPTS", 5))
    with transaction.atomic():
        OTPCode.objects.filter(
            user=user, channel=channel, purpose=purpose, consumed_at__isnull=True
        ).update(consumed_at=now)
        otp = OTPCode.objects.create(
            user=user,
            channel=channel,
            destination=destination,
            purpose=purpose,
            code_hash=make_password(code),
            expires_at=now + timedelta(seconds=ttl),
            max_attempts=max_attempts,
        )
    delivery = _deliver(channel, destination, code, purpose)
    return otp, delivery


def verify_otp(user, channel: str, purpose: str, code: str, destination: str | None = None):
    """Verify a code and consume it. Raises OTPError on any failure."""
    if not code:
        raise OTPError("A code is required.", code="missing_code")
    now = timezone.now()
    error: OTPError | None = None
    otp = None
    with transaction.atomic():
        queryset = OTPCode.objects.select_for_update().filter(
            user=user, channel=channel, purpose=purpose, consumed_at__isnull=True
        )
        if destination:
            queryset = queryset.filter(destination=destination)
        otp = queryset.order_by("-created_at").first()
        if otp is None:
            error = OTPError("No active code was found.", code="otp_not_found")
        elif otp.expires_at <= now:
            otp.consumed_at = now
            otp.save(update_fields=["consumed_at", "updated_at"])
            error = OTPError("The code has expired.", code="otp_expired")
        elif otp.attempts >= otp.max_attempts:
            error = OTPError("Too many incorrect attempts.", code="otp_locked")
        elif not check_password(code, otp.code_hash):
            otp.attempts += 1
            otp.save(update_fields=["attempts", "updated_at"])
            remaining = max(0, otp.max_attempts - otp.attempts)
            error = OTPError(
                "The code is incorrect.", code="otp_invalid", remaining_attempts=remaining
            )
        else:
            otp.consumed_at = now
            otp.save(update_fields=["consumed_at", "updated_at"])
    if error is not None:
        raise error
    return otp
