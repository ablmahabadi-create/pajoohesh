# Test report

Last verified: 2026-12-21.

## Result

- **154 automated tests pass** on PostgreSQL 17 (`DB_ENGINE=postgresql`,
  `POSTGRES_HOST=127.0.0.1`, `POSTGRES_PORT=5433`).
- **154 automated tests pass** on SQLite (`DB_ENGINE=sqlite`).
- **154 automated tests pass** inside the Docker Compose `web` container.
- `manage.py check` reports no issues.
- `manage.py makemigrations --check` reports no pending migrations.
- OpenAPI schema generation reports **0 errors and 0 warnings**.

## Breakdown

| Area | File | Tests |
|---|---|---|
| Accounts | `accounts/test_registration.py` | 1 |
| Auth sessions / JWT / admin user management | `accounts/test_auth.py` | 12 |
| OTP authentication (email + SMS) | `accounts/test_otp.py` | 10 |
| API docs / schema / health / request ID | `common/tests.py` | 5 |
| Demo fixtures / bilingual examples | `common/test_seed.py` | 1 |
| Security (§31.4) | `common/test_security.py` | 14 |
| Opportunities / editorial / optimistic concurrency | `opportunities/tests.py` | 11 |
| Eligibility engine | `opportunities/test_eligibility.py` | 3 |
| Management import / rollback | `opportunities/test_management_import.py` | 9 |
| Product scenarios (§31.5) | `opportunities/test_product_scenarios.py` | 50 |
| Published-record revision workflow | `opportunities/test_revisions.py` | 7 |
| Search engine | `search/test_search_engine.py` | 10 |
| Submissions | `submissions/tests.py` | 1 |
| Workspace / alerts / import-export | `workspace/tests.py` | 19 |
| Workspace access | `workspace/test_access.py` | 1 |

## Covered areas

- Model and domain logic: dates, money, deduplication, eligibility, search
  normalization/ranking, editorial workflow, optimistic concurrency.
- APIs: authentication, permissions, workspace CRUD, submissions, search,
  eligibility, export/import, management batch import, revisions, schema/docs.
- OTP authentication: email and SMS one-time codes, resend cooldown, max
  attempts lockout, expiry, single-use, login token issuance, and phone/email
  verification.
- Security: cross-user isolation, anonymous/role access, SQL injection, SSRF,
  unified errors, auth rate limiting.
- All 50 product scenarios listed in spec §31.5.
- Scheduled alerts: digests, frequency windows, language selection, watchlists,
  upcoming deadlines.
- Management CSV/JSON import: preview, per-row errors, atomic apply, rollback.
- Published-record revisions: draft, review, publish, stale-version conflict.
- Docker Compose end to end: PostgreSQL, Redis, web, worker and beat started;
  migrations applied; `/health/` returned 200.

## Search benchmark

`python manage.py search_benchmark --rows 500 --queries 5` on the local
PostgreSQL 17 development database (500 synthetic published opportunities,
50 search runs over 10 Persian/English queries):

| Metric | Value |
|---|---|
| avg | 40.388 ms |
| p50 | 33.149 ms |
| p95 | 145.941 ms |
| max | 150.036 ms |
| avg hits | 110 |

SQLite (50 synthetic rows, 20 runs): avg 18.899 ms, p50 16.777 ms,
p95 24.866 ms, max 42.536 ms. These are single-machine development numbers,
not production capacity guarantees.

## Not yet covered / known gaps

- Email delivery against a real external provider (SMTP settings are env-driven
  and tested with the in-memory backend; no provider credentials are configured).
- SMS delivery against a real gateway (the `HttpSMSBackend` is wired via
  `SMS_*` env vars and tested with a mocked HTTP call; the default is the
  console backend and no provider credentials are configured).
- PostgreSQL pre-orders candidates in the database (tier annotation + `pg_trgm`
  filter), but final exact tier verification and related-concept classification
  run in Python.
- Tests are not proof that every acceptance criterion in §36 is satisfied.
