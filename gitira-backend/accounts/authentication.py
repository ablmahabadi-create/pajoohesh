"""JWT authentication with per-user token versioning for immediate revocation."""

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken
from drf_spectacular.extensions import OpenApiAuthenticationExtension


class VersionedJWTAuthenticationScheme(OpenApiAuthenticationExtension):
    target_class = "accounts.authentication.VersionedJWTAuthentication"
    name = "jwtAuth"

    def get_security_definition(self, auto_schema):
        return {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}


def token_version_matches(user, token) -> bool:
    claim = token.get("tv")
    if claim is None:
        return True
    profile = getattr(user, "profile", None)
    if profile is None:
        return True
    try:
        return int(claim) == profile.token_version
    except (TypeError, ValueError):
        return False


class VersionedJWTAuthentication(JWTAuthentication):
    """Rejects access tokens issued before a logout-all / password change."""

    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if not token_version_matches(user, validated_token):
            raise InvalidToken("Token has been revoked.")
        return user
