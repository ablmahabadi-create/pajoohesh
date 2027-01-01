from django.urls import path
from rest_framework.routers import DefaultRouter

from .admin_views import AdminUserViewSet
from .role_views import AdminRoleViewSet
from .views import (
    ActiveSessionsView,
    ChangePasswordView,
    DeleteAccountView,
    LoginView,
    LogoutAllView,
    LogoutView,
    MeView,
    OTPRequestView,
    OTPVerifyView,
    PasswordResetConfirmView,
    PasswordResetView,
    PreferencesView,
    ProfileView,
    RegisterView,
    ResendVerificationView,
    RevokeSessionView,
    VerifyEmailView,
    VersionedTokenRefreshView,
)

router = DefaultRouter()
router.register("admin/users", AdminUserViewSet, basename="admin-user")
router.register("admin/roles", AdminRoleViewSet, basename="admin-role")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/logout-all/", LogoutAllView.as_view(), name="auth-logout-all"),
    path("auth/refresh/", VersionedTokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/sessions/", ActiveSessionsView.as_view(), name="auth-sessions"),
    path("auth/sessions/<str:jti>/", RevokeSessionView.as_view(), name="auth-session-revoke"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("auth/delete-account/", DeleteAccountView.as_view(), name="auth-delete-account"),
    path("auth/otp/request/", OTPRequestView.as_view(), name="auth-otp-request"),
    path("auth/otp/verify/", OTPVerifyView.as_view(), name="auth-otp-verify"),
    path("auth/verify-email/resend/", ResendVerificationView.as_view(), name="auth-verify-email-resend"),
    path("auth/verify-email/", VerifyEmailView.as_view(), name="auth-verify-email"),
    path("auth/password-reset/", PasswordResetView.as_view(), name="auth-password-reset"),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view(), name="auth-password-reset-confirm"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("me/profile/", ProfileView.as_view(), name="me-profile"),
    path("me/preferences/", PreferencesView.as_view(), name="me-preferences"),
] + router.urls
