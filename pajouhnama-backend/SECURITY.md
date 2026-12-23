# Security

## Authentication

- Django password hashing.
- JWT access/refresh tokens via `djangorestframework-simplejwt`.
- Refresh token rotation and blacklisting; logout blacklists the supplied
  refresh token and verifies it belongs to the requesting user.
- Per-user `token_version` claim (`tv`) enforced by
  `accounts.authentication.VersionedJWTAuthentication` and the refresh
  serializer, so logout-all, password change and account deletion revoke access
  tokens immediately (not just refresh tokens).
- Active-session management: `GET /auth/sessions/` lists outstanding refresh
  sessions; `DELETE /auth/sessions/{jti}/` revokes one; `POST /auth/logout-all/`
  revokes all and bumps `token_version`.
- `POST /auth/change-password/` verifies the current password, validates the new
  one, and revokes all sessions. `POST /auth/delete-account/` requires the
  current password and explicit confirmation, then deletes the account and its
  personal data.
- Email verification and password reset use Django's token generator.
- Password reset responses are identical for existing and non-existing
  accounts to avoid account enumeration.

## OTP authentication (email + SMS)

- `POST /auth/otp/request/` and `POST /auth/otp/verify/` support one-time codes
  delivered by email or SMS for login, email verification and phone
  verification.
- Codes are generated with `secrets`, stored only as Django password hashes
  (never plaintext), expire after `OTP_TTL_SECONDS` (default 300), allow at most
  `OTP_MAX_ATTEMPTS` (default 5) wrong tries, are single-use, and new requests
  invalidate older unconsumed codes.
- Resend cooldown (`OTP_RESEND_COOLDOWN_SECONDS`, default 60) returns HTTP 429.
  Login requests for unknown accounts return a generic response to avoid
  account enumeration.
- SMS delivery uses a pluggable backend (`SMS_BACKEND`). `ConsoleSMSBackend`
  only logs for development; `HttpSMSBackend` posts JSON to an
  operator-configured `SMS_API_URL` with credentials from environment variables.

## Authorization

- Role-based permissions in `common/permissions.py`: `IsAdminRole`,
  `IsEditor`, `IsReviewer`, `IsSourceManager`, `IsOwnerOrStaff`.
- All personal workspace querysets are filtered to `request.user`.
- Object-level checks prevent cross-user access; foreign IDs return 404.
- Editorial endpoints require the appropriate role; anonymous requests get 401.
- Admin user management (`/admin/users/`, `IsAdminRole`) supports listing,
  activation/deactivation and role assignment, with audit logging. Only a
  Super Admin can grant `Admin`/`Super Admin`; admins cannot modify their own
  account or privileged accounts.

## Input validation and SSRF

- Serializers validate all write payloads; unknown import fields are rejected.
- `common/validators.py` rejects non-http(s) schemes and localhost/private
  network hosts on suggestion, correction, source, organization and
  opportunity write URLs.
- Filtering and ordering use allowlists; user-supplied field names are not
  interpolated into SQL.
- ORM is used throughout (no raw SQL with user input).

## Rate limiting and brute-force protection

- Global anonymous/user throttles plus scoped `auth` and `submission` throttles
  (`common/throttling.py`, `config/settings/base.py`).
- Login/register/password-reset are covered by `AuthScopedThrottle`.

## Error handling and information disclosure

- `common/exceptions.py` normalizes errors into a single envelope with an
  opaque `request_id`; internal tracebacks are not returned.
- Public tracking endpoints return only status fields, not internal review
  notes.
- Unpublished records are excluded from public querysets.

## Data protection

- Personal data is stored separately from public opportunity tables.
- Personal export/import is scoped to the authenticated user.
- Data deletion requests are recorded in the audit log with a tracking ID.
- Secrets are read from environment variables; no real secrets are committed.

## Known gaps

- CORS origins must be configured via `CORS_ALLOWED_ORIGINS` in production.
- Email delivery uses the console backend by default; production requires a configured provider and credentials.

## Development access

- Development-only quick login routes are not exposed. Admin and regular users must authenticate through the standard JWT login flow (`POST /api/v1/auth/login/`).
- Frontend session detection validates the stored refresh token by calling `GET /api/v1/auth/me/`; the mere presence of a value in browser storage is not treated as authentication.
