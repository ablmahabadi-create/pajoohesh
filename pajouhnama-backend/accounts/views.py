from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from common.clock import now as clock_now
from common.throttling import AuthScopedThrottle

from .models import UserPreferences, UserProfile
from .otp import OTPCooldown, OTPError, issue_tokens, request_otp, verify_otp
from .serializers import (
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    DeleteAccountSerializer,
    OTPRequestSerializer,
    OTPVerifySerializer,
    PasswordResetConfirmSerializer,
    PasswordResetSerializer,
    RegisterSerializer,
    UserPreferencesSerializer,
    UserProfileSerializer,
    UserSerializer,
    VerifyEmailSerializer,
    VersionedTokenRefreshSerializer,
)

User = get_user_model()


def _audit(actor, action, target_id=None, metadata=None):
    from audit.models import AuditLog

    AuditLog.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action=action,
        target_type="user",
        target_id=str(target_id if target_id is not None else getattr(actor, "pk", "")),
        metadata=metadata or {},
    )


def _blacklist_all_sessions(user) -> int:
    count = 0
    for token in OutstandingToken.objects.filter(user=user):
        _, created = BlacklistedToken.objects.get_or_create(token=token)
        if created:
            count += 1
    return count


def _otp_destination(user, channel: str) -> str:
    if channel == "email":
        return (user.email or "").strip()
    profile, _ = UserProfile.objects.get_or_create(user=user)
    return (profile.phone_number or "").strip()


def _find_user_by_identifier(channel: str, identifier: str):
    value = (identifier or "").strip()
    if not value:
        return None
    if channel == "email":
        return User.objects.filter(email__iexact=value, is_active=True).first()
    return User.objects.filter(profile__phone_number=value, is_active=True).first()


def _send_verification_email(request, user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    path = f"/api/v1/auth/verify-email/?uid={uid}&token={token}"
    send_mail(
        subject="PajouhNama — verify your email",
        message=f"Verify your email by visiting: {path}",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=True,
    )
    return uid, token


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=RegisterSerializer, responses={201: OpenApiTypes.OBJECT}, tags=["auth"])
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        _send_verification_email(request, user)
        return Response(
            {"id": user.id, "username": user.username, "message": "Account created. Please verify your email."},
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]


class VersionedTokenRefreshView(TokenRefreshView):
    serializer_class = VersionedTokenRefreshSerializer
    permission_classes = [AllowAny]


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        token = request.data.get("refresh")
        if not token:
            return Response({"detail": "refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            refresh = RefreshToken(token)
            if str(refresh.get("user_id")) != str(request.user.pk):
                return Response({"detail": "Invalid token."}, status=status.HTTP_400_BAD_REQUEST)
            refresh.blacklist()
        except TokenError:
            return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Logged out."})


class LogoutAllView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        with transaction.atomic():
            profile, _ = UserProfile.objects.get_or_create(user=request.user)
            profile.token_version += 1
            profile.save(update_fields=["token_version", "updated_at"])
            revoked = _blacklist_all_sessions(request.user)
            _audit(request.user, "auth:logout_all", metadata={"revoked_sessions": revoked})
        return Response({"detail": "All sessions have been logged out.", "revoked_sessions": revoked})


class ActiveSessionsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=OpenApiTypes.OBJECT, tags=["auth"])
    def get(self, request):
        now = timezone.now()
        current_jti = request.query_params.get("current")
        tokens = (
            OutstandingToken.objects.filter(user=request.user, expires_at__gt=now)
            .select_related("blacklistedtoken")
            .order_by("-created_at")
        )
        results = []
        for token in tokens:
            try:
                revoked = token.blacklistedtoken is not None
            except BlacklistedToken.DoesNotExist:
                revoked = False
            results.append(
                {
                    "id": token.jti,
                    "created_at": token.created_at,
                    "expires_at": token.expires_at,
                    "revoked": revoked,
                    "is_current": bool(current_jti and token.jti == current_jti),
                }
            )
        return Response({"results": results, "count": len(results)})


class RevokeSessionView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def delete(self, request, jti):
        token = OutstandingToken.objects.filter(user=request.user, jti=jti).first()
        if token is None:
            return Response({"detail": "Session not found."}, status=status.HTTP_404_NOT_FOUND)
        BlacklistedToken.objects.get_or_create(token=token)
        _audit(request.user, "auth:session_revoked", metadata={"jti": jti})
        return Response({"detail": "Session revoked."})


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=ChangePasswordSerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data["current_password"]):
            return Response({"detail": "Current password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
        from django.core.exceptions import ValidationError as DjangoValidationError
        from rest_framework.exceptions import ValidationError as APIValidationError

        try:
            validate_password(serializer.validated_data["new_password"], user=request.user)
        except DjangoValidationError as exc:
            raise APIValidationError({"new_password": exc.messages}) from exc
        with transaction.atomic():
            request.user.set_password(serializer.validated_data["new_password"])
            request.user.save(update_fields=["password"])
            profile, _ = UserProfile.objects.get_or_create(user=request.user)
            profile.token_version += 1
            profile.save(update_fields=["token_version", "updated_at"])
            _blacklist_all_sessions(request.user)
            _audit(request.user, "auth:password_changed")
        return Response({"detail": "Password changed. Please log in again."})


class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=DeleteAccountSerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        serializer = DeleteAccountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not serializer.validated_data["confirm"]:
            return Response(
                {"detail": "Account deletion must be explicitly confirmed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not request.user.check_password(serializer.validated_data["password"]):
            return Response({"detail": "Password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
        user = request.user
        user_id = user.pk
        with transaction.atomic():
            _audit(user, "auth:account_deleted", target_id=user_id)
            user.delete()
        return Response({"detail": "Account deleted."}, status=status.HTTP_200_OK)


class ResendVerificationView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        if profile.email_verified_at:
            return Response({"detail": "Email is already verified."})
        _send_verification_email(request, request.user)
        return Response({"detail": "Verification email sent."})


class OTPRequestView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=OTPRequestSerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        serializer = OTPRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        channel = serializer.validated_data["channel"]
        purpose = serializer.validated_data["purpose"]
        identifier = (serializer.validated_data.get("identifier") or "").strip()

        if request.user.is_authenticated:
            user = request.user
        else:
            user = _find_user_by_identifier(channel, identifier)

        if user is None:
            if purpose == "login":
                return Response(
                    {
                        "detail": "If the account exists, a code has been sent.",
                        "expires_in": int(getattr(settings, "OTP_TTL_SECONDS", 300)),
                    }
                )
            return Response({"detail": "Account not found."}, status=status.HTTP_400_BAD_REQUEST)

        destination = identifier or _otp_destination(user, channel)
        if not destination:
            return Response(
                {"detail": f"No {channel} address is available for this account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            request_otp(user, channel, purpose, destination)
        except OTPCooldown as exc:
            return Response(
                {"detail": str(exc), "code": exc.code, "retry_after": exc.retry_after},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        except OTPError as exc:
            return Response(
                {"detail": str(exc), "code": exc.code}, status=status.HTTP_400_BAD_REQUEST
            )
        except Exception:
            return Response(
                {"detail": "Could not send the code. Try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(
            {
                "detail": "Code sent.",
                "channel": channel,
                "purpose": purpose,
                "expires_in": int(getattr(settings, "OTP_TTL_SECONDS", 300)),
                "resend_after": int(getattr(settings, "OTP_RESEND_COOLDOWN_SECONDS", 60)),
            }
        )


class OTPVerifyView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=OTPVerifySerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        serializer = OTPVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        channel = serializer.validated_data["channel"]
        purpose = serializer.validated_data["purpose"]
        code = serializer.validated_data["code"]
        identifier = (serializer.validated_data.get("identifier") or "").strip()

        if request.user.is_authenticated:
            user = request.user
        else:
            user = _find_user_by_identifier(channel, identifier)
        if user is None:
            return Response({"detail": "Invalid code."}, status=status.HTTP_400_BAD_REQUEST)

        destination = identifier or _otp_destination(user, channel)
        try:
            verify_otp(user, channel, purpose, code, destination=destination)
        except OTPError as exc:
            http_status = (
                status.HTTP_429_TOO_MANY_REQUESTS
                if exc.code == "otp_locked"
                else status.HTTP_400_BAD_REQUEST
            )
            return Response({"detail": str(exc), "code": exc.code, **exc.extra}, status=http_status)

        profile, _ = UserProfile.objects.get_or_create(user=user)
        verified_at = clock_now()
        update_fields = []
        if channel == "email" and purpose in {"login", "verify_email"} and not profile.email_verified_at:
            profile.email_verified_at = verified_at
            update_fields.append("email_verified_at")
        if channel == "sms" and purpose in {"login", "verify_phone"} and not profile.phone_verified_at:
            profile.phone_verified_at = verified_at
            update_fields.append("phone_verified_at")
        if update_fields:
            update_fields.append("updated_at")
            profile.save(update_fields=update_fields)

        if purpose == "login":
            tokens = issue_tokens(user)
            _audit(user, "auth:otp_login", metadata={"channel": channel})
            return Response({**tokens, "user": UserSerializer(user).data})
        _audit(user, f"auth:otp_{purpose}", metadata={"channel": channel})
        return Response({"detail": "Verified.", "purpose": purpose, "channel": channel})


class VerifyEmailView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(parameters=[VerifyEmailSerializer], responses=OpenApiTypes.OBJECT, tags=["auth"])
    def get(self, request):
        return self._verify(request.query_params)

    @extend_schema(request=VerifyEmailSerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        return self._verify(request.data)

    def _verify(self, data):
        serializer = VerifyEmailSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        try:
            user_id = force_str(urlsafe_base64_decode(serializer.validated_data["uid"]))
            user = User.objects.get(pk=user_id)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            return Response({"detail": "Invalid verification link."}, status=status.HTTP_400_BAD_REQUEST)
        if not default_token_generator.check_token(user, serializer.validated_data["token"]):
            return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.email_verified_at = clock_now()
        profile.save(update_fields=["email_verified_at"])
        return Response({"detail": "Email verified."})


class PasswordResetView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=PasswordResetSerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            send_mail(
                subject="PajouhNama — password reset",
                message=f"Reset your password: /api/v1/auth/password-reset/confirm/?uid={uid}&token={token}",
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
        # Always return the same message to avoid account enumeration.
        return Response({"detail": "If the address exists, a reset link has been sent."})


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthScopedThrottle]

    @extend_schema(request=PasswordResetConfirmSerializer, responses=OpenApiTypes.OBJECT, tags=["auth"])
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user_id = force_str(urlsafe_base64_decode(serializer.validated_data["uid"]))
            user = User.objects.get(pk=user_id)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            return Response({"detail": "Invalid reset link."}, status=status.HTTP_400_BAD_REQUEST)
        if not default_token_generator.check_token(user, serializer.validated_data["token"]):
            return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)
        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError
        from rest_framework.exceptions import ValidationError as APIValidationError

        new_password = serializer.validated_data["new_password"]
        try:
            validate_password(new_password, user=user)
        except ValidationError as exc:
            raise APIValidationError({"new_password": exc.messages}) from exc
        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated."})


class MeView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        UserProfile.objects.get_or_create(user=self.request.user)
        UserPreferences.objects.get_or_create(user=self.request.user)
        return self.request.user


class ProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_object(self):
        profile, _ = UserProfile.objects.get_or_create(user=self.request.user)
        return profile


class PreferencesView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = UserPreferencesSerializer

    def get_object(self):
        preferences, _ = UserPreferences.objects.get_or_create(user=self.request.user)
        return preferences
