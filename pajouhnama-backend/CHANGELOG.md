# Changelog

## 2026-12-24 — R09 Public Website & Submissions

### Added
- `RecordSuggestion` model and migration `submissions/0003_recordsuggestion.py`
  for research need, conference and source suggestions.
- Public `POST /api/v1/submissions/record-suggestions/` and tracking
  `GET /api/v1/submissions/record-suggestions/{tracking_id}/`.
- Editorial `/api/v1/editorial/record-suggestions/` list/retrieve plus
  `approve/` and `reject/` actions for reviewers.
- 5 new submission tests (validation, consent, URL safety, tracking privacy,
  reviewer permissions, generic correction request and contact).

## 2026-12-24 — R08 Scientific Conferences

### Added
- New `conferences` Django app: `Conference`, `ConferenceIndexing`,
  `ConferenceDeadlineExtension`, `ConferenceRevision`.
- Public API `/api/v1/conferences/` (list, detail, facets, calendar, ICS) with
  search, filters, ordering and pagination; only published records are public.
- Editorial API `/api/v1/editorial/conferences/` (draft, review, publish,
  archive, extend-deadline, revision workflow) and
  `/api/v1/editorial/conference-indexings/` (claim vs independent verification).
- `UserConferenceState` + `/api/v1/me/saved-conferences/`.
- Nullable `conference` relations on workspace folder items, notes, planner
  tasks, calendar events and reminders; new calendar event kinds
  `conference_deadline` and `conference_event`.
- `CorrectionRequest.conference` for conference error reports.
- Search includes published conferences (`record_type=conference`,
  `collection_type=conferences`).
- 21 conference tests (public visibility, filters, collections, independent
  statuses, calendar, ICS, search, editorial workflow, extensions, indexing
  claims, workspace integration).

## 2026-12-21

### Added
- OTP authentication via email and SMS: request/verify endpoints
  (`/api/v1/auth/otp/request/`, `/api/v1/auth/otp/verify/`) for login, email
  verification and phone verification. Codes are hashed, expire, are single-use,
  and enforce resend cooldown and max-attempt lockout. Pluggable SMS backend
  (`ConsoleSMSBackend` default, `HttpSMSBackend` via `SMS_*` env vars) and full
  OTP/SMS settings in `.env.example`. 10 new tests.
- Ops hardening: `/health/` now returns 503 when the database is unavailable,
  `/health/?deep=1` adds a Redis connectivity probe, and email verification is
  throttled. 4 new tests.
- Database-side search pre-ordering: PostgreSQL candidates are annotated and
  ordered by match tier before slicing, so limited searches keep the best
  matches. 1 new test.
- Full SMTP email configuration via environment variables (`EMAIL_HOST`,
  `EMAIL_PORT`, TLS/SSL, credentials, timeout) plus a test confirming
  registration sends the verification email.
- `README-fa.md` rewritten with the complete 13-step setup guide (spec §37) and
  `.env.example` expanded with email, CORS and JWT settings.
- Authentication/session completion (§22/§19): active-session list and
  revocation, logout-all, change password, account deletion, resend email
  verification, per-user token versioning (immediate access-token revocation),
  and admin user management (`/api/v1/admin/users/`) with privilege-escalation
  guards. 11 new tests.
- Optimistic concurrency control on opportunities: `version` field,
  `If-Match`/body `version` checks, HTTP 409 `CONFLICT`.
- Management CSV/JSON batch import (`/api/v1/editorial/import/opportunities/`)
  with preview, per-row errors, atomic apply, batch history and rollback.
- Published-record revision workflow (`revisions/` → review → publish) with
  `ChangeEvent` tracking and stale-version conflict detection.
- `search_benchmark` management command with measured PostgreSQL/SQLite
  latency results.
- Scheduled alerts (§25): saved-search digests (daily/weekly/monthly),
  watchlist notifications, upcoming-deadline scan, Celery Beat entries.
- Import/export (§28): full JSON export, CSV ZIP export, ICS export, extended
  versioned import (folders, reminders, calendar events, merge/replace), legacy
  `atlas-data` localStorage migration endpoint.
- OpenAPI schema annotations for all APIViews, serializer return type hints and
  enum-name overrides (0 errors / 0 warnings).
- Public-URL validation (SSRF protection) on write serializers.
- 50 product-scenario tests (§31.5) and 14 security tests (§31.4).
- Required documentation: ARCHITECTURE, DATA-DICTIONARY, DATABASE-ERD,
  API-CONTRACTS, ELIGIBILITY-ENGINE, SECURITY, MIGRATION-PLAN,
  DATABASE-OPERATIONS, BACKGROUND-JOBS, TEST-REPORT, DEFERRED-FEATURES,
  BACKEND-AUDIT, README-en.
- Docker: Dockerfile uses the official AWS ECR Public mirror of
  `python:3.12-slim`; image builds and full Compose stack (db, redis, web,
  worker, beat) verified.
- Packaging: split `requirements/base.txt`, `dev.txt`, `prod.txt`; added
  `pyproject.toml`.
- Seed fixtures test confirming the two mandatory bilingual search examples.

### Fixed
- Saved-search event matching now reuses the shared matcher and respects
  alert-rule language.
- Watchlists are notified for matching events with duplicate suppression.
- Persian alert titles corrected from mojibake to real UTF-8 Persian.

### Previously completed
- Core Django apps, models, migrations, DRF API layer, JWT auth, eligibility
  engine, editorial review workflow, workspace APIs, submissions, audit logging,
  PostgreSQL trigram search indexes, Docker/PostgreSQL/Redis integration.
