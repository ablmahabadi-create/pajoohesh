# Backend audit

Baseline audit of the backend against the master specification (§35).

## Repository state

- The workspace root is not a Git repository; the backend lives in
  `pajouhnama-backend/`.
- Pre-existing frontend code at the repo root was not modified.
- Python: 3.12 virtual environment at `pajouhnama-backend/.venv`.
- Dependencies: `requirements.txt` (Django 6, DRF, simplejwt, django-filter,
  drf-spectacular, django-cors-headers, celery, redis, psycopg).

## Infrastructure

- Settings split into `base.py`, `dev.py`, `prod.py`; secrets via environment
  variables; `.env.example` provided.
- PostgreSQL 17 and Redis run via Docker Compose; health check at `/health/`.
- Celery worker and beat configured; eager mode default for local dev.
- Docker Compose verified end to end (PostgreSQL, Redis, web, worker, beat);
  the Dockerfile uses the official AWS ECR Public mirror of `python:3.12-slim`
  because Docker Hub returned HTTP 403 in this environment.

## Data model

- 12 domain apps with models, migrations and admin registration.
- Opportunities and research needs are independent.
- Programs, rounds and topics are separate entities.
- Organizations have independent role assignments.
- Geography (countries) and disciplines are normalized and related through
  explicit through-models.
- Financial fields are structured on `Opportunity` and `FinancialInfo`.
- Dates are stored with original and normalized values, timezone/calendar
  metadata and precision.
- Documents, evidence and translations use generic foreign keys.
- Change events, amendments and deduplication records are modeled.

## Business logic

- Date/status derivation, money handling, deduplication and eligibility engine
  implemented and tested.
- Editorial workflow: review required before publish; edits invalidate review;
  published records protected; status changes roll back on failure.
- Bilingual search with Persian normalization, glossary expansion, related
  concepts and deterministic ranking tiers.
- Scheduled notifications, watchlists, digests and deadline scans.

## API and security

- Versioned `/api/v1/` endpoints; OpenAPI schema clean; Swagger UI available.
- JWT auth, role permissions, object-level isolation, throttling, unified error
  envelope, SSRF URL validation.
- Export/import and legacy localStorage migration.

## Test baseline

- 154 automated tests pass on PostgreSQL, SQLite and inside Docker Compose.
- All 50 product scenarios (§31.5) and 14 security tests (§31.4) implemented.

## Remaining gaps

- Production email provider credentials (SMTP settings are fully wired and
  env-driven; no real provider credentials in this environment).
- Production SMS gateway credentials (the `HttpSMSBackend` is wired and
  env-driven; no real provider credentials in this environment).
- Fully database-side ranking: PostgreSQL filters with `pg_trgm` and pre-orders
  candidates by tier in the database, but final exact tier verification and
  related-concept classification run in Python.

Implemented since the baseline: optimistic concurrency control (`version`,
`If-Match`, HTTP 409), management CSV/JSON batch import with preview, per-row
errors, atomic apply and rollback, the published-record revision workflow
(draft → review → publish with `ChangeEvent`), and the `search_benchmark`
management command.
