# Project status - 2026-12-24 (R13 update)

## R13 update (2026-12-24)

- Added `AdminUserViewSet` for admin user management including user creation and filtering.
- Added date filters and export action for audit logs in `AuditLogViewSet`.
- Added `AdminDashboardAnalyticsView` for admin analytics dashboard.
- Added corresponding tests for all new functionality.

# Project status - 2026-12-24 (R09 update)

## R09 update (2026-12-24)

- Added `RecordSuggestion` (`submissions/0003_recordsuggestion.py`) with public
  create + tracking endpoints and reviewer-only editorial list/approve/reject.
- Backend suite: **180 tests pass** on SQLite; `schema.yaml` regenerated
  (0 errors, 3 non-blocking warnings).
- See the R09 notes in `docs/FRONTEND-COVERAGE.md` and `PROJECT-STATUS.md`.

# Project status - 2026-12-24 (R08 update)

# Project status - 2026-12-21

This backend is feature-complete for the master specification's backend scope
(A1-A36) except for the explicitly deferred items listed in
`DEFERRED-FEATURES.md` and the honest gaps below.

## R08 update (2026-12-24)

- New `conferences` app added (models, migrations, serializers, filters, public
  and editorial viewsets, admin, 21 tests). Django check passes and the full
  backend suite is now **175 automated tests, all passing** on SQLite.
- `schema.yaml` regenerated with OpenAPI 3 contracts for conferences
  (`python manage.py spectacular`; 0 errors, 3 non-blocking warnings).
- Workspace migrations are non-destructive: adds `UserConferenceState`,
  nullable `conference` links on folder items/notes/tasks/calendar/reminders,
  new calendar event kinds, and `CorrectionRequest.conference`.
- Existing statements below describe the pre-R08 snapshot (154 tests) and are
  kept for history.

## Verified locally (pre-R08 snapshot)

- Django checks and **154 automated tests pass** on PostgreSQL 17, SQLite and
  inside the Docker Compose `web` container. All migrations are applied to the
  development PostgreSQL volume.
- Docker Compose is verified end to end: PostgreSQL 17, Redis, web, Celery
  worker and Celery beat run; `migrate` succeeds; `/health/` returns
  `200 {"status":"ok","database":"postgresql"}`. The Dockerfile uses the
  official AWS ECR Public mirror of `python:3.12-slim` because Docker Hub
  returned HTTP 403 in this environment.
- Editorial workflow: review required before publish; editing a draft clears
  review; direct editing of published records is blocked. Published records are
  changed through the revision workflow (`revisions/` +' review +' publish) with
  `ChangeEvent` tracking and stale-version conflict detection.
- Optimistic concurrency: `Opportunity.version` with `If-Match`/body `version`
  checks returning HTTP 409 `CONFLICT`.
- Management CSV/JSON batch import (`/api/v1/editorial/import/opportunities/`)
  with preview, per-row error report, atomic apply, batch history and rollback
  (`/api/v1/editorial/import/batches/{id}/rollback/`).
- Personal-data export supports JSON (all personal sections), CSV (ZIP of
  per-section CSVs) and ICS; versioned import supports notes, tasks, saved
  searches, folders, reminders and calendar events with preview, stable IDs,
  duplicate skipping, merge/replace (replace requires confirmation) and atomic
  rollback. Legacy `atlas-data` localStorage is migrated via
  `/api/v1/me/import/legacy/`.
- Search: Persian/English normalization, glossary expansion, related concepts,
  deterministic ranking tiers, PostgreSQL `pg_trgm` candidate selection plus
  database-side tier pre-ordering (important for limited slices), and a
  `search_benchmark` management command with real measured latencies.
- Email: full SMTP settings (`EMAIL_HOST`, `EMAIL_PORT`, TLS/SSL, credentials,
  timeout) are environment-driven; delivery is tested with Django's in-memory
  backend. No real provider credentials are configured.
- Operations: `/health/` returns 503 when the database is unavailable and
  `/health/?deep=1` adds a Redis connectivity probe; every response carries
  `X-Request-ID`.
- Authentication (A22): JWT with rotation/blacklist, per-user token versioning
  for immediate revocation, email verification/resend, password reset, change
  password, active-session listing/revocation, logout-all, account deletion,
  brute-force throttling, and admin user management (`/admin/users/`) with
  privilege-escalation guards.
- OTP authentication: one-time codes delivered by email and SMS
  (`/api/v1/auth/otp/request/`, `/api/v1/auth/otp/verify/`) for login, email
  verification and phone verification, with resend cooldown, attempt limits,
  expiry and single-use enforcement.
- Quick login endpoints: `/admin/quick-login/` and `/quick-user-login/` for
  development without credential entry.

## Honest remaining gaps

- Production email provider: SMTP settings are fully wired, but no real provider
  credentials are configured in this environment; delivery is verified with
  Django's locmem backend in tests.
- Production SMS provider: `HttpSMSBackend` is wired via `SMS_*` env vars, but
  no real gateway credentials are configured; the default `ConsoleSMSBackend`
  logs codes instead of sending them.
- PostgreSQL pre-orders candidates in the database, but final exact tier
  verification and related-concept classification still run in Python.
- Frontend search UI development: see frontend notes below.
- The detail page at `/[lang]/opportunities/[id]/[slug]` has JSX structure
  conflicts with Next.js dynamic routing that need resolution. The search,
  opportunities list, and advanced search pages compile successfully.

## Documentation (A33)

ARCHITECTURE, DATA-DICTIONARY, DATABASE-ERD, API-CONTRACTS, ELIGIBILITY-ENGINE,
SECURITY, MIGRATION-PLAN, DATABASE-OPERATIONS, BACKGROUND-JOBS, TEST-REPORT,
DEFERRED-FEATURES, BACKEND-AUDIT, CHANGELOG, SEARCH-ENGINE, README-en,
README-fa, DOCKER-STATUS-fa.

## Latest changes

- Quick login endpoints for admin and user development (`/admin/quick-login/`,
  `/quick-user-login/`)
- Search engine benchmark with measured PostgreSQL/SQLite results
- Search page, opportunities list, and advanced search implemented in [lang]
- Opportunity card component and search UI designed with UI/UX Pro Max
- Bilingual (Persian/English) support throughout
- Optimistic concurrency control on opportunities (`version`, `If-Match`,
  HTTP 409) with 4 tests.
- Management CSV/JSON batch import with preview, per-row errors, atomic apply,
  batch history and rollback, with 9 tests.
- Published-record revision workflow (draft +' review +' publish, stale-version
  conflict, `ChangeEvent`), with 7 tests.
- Search benchmark management command and measured PostgreSQL/SQLite results.
- OpenAPI schema regenerated with 0 errors and 0 warnings.
- Authentication/session completion: active sessions, logout-all, change
  password, account deletion, resend verification, versioned JWT authentication
  and admin user management, with 11 new tests.
- Ops hardening: deep health check (DB + Redis), 503 on DB failure, request-ID
  echo, and throttling on email verification. 4 new tests.
- Frontend [lang] search, opportunities, and advanced search pages implemented
- format.ts fix for currency symbol nullish coalescing
- [lang] directory structure created for search/opportunities pages
- Dynamic route [id]/[slug].tsx removed to resolve Next.js routing conflicts;
  detail page design to be implemented with flat routing