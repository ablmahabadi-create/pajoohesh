# PajouhNama backend

Django backend for PajouhNama: research opportunities and needs, bilingual
search, eligibility engine, personal workspace, submissions/corrections,
notifications, import/export and editorial/admin management.

## Prerequisites

- Python 3.12 (for non-Docker runs)
- Docker and Docker Compose (recommended)
- PostgreSQL 17 and Redis 7 (provided by Docker Compose)

## 1. Install Docker

Install and start Docker Desktop, then verify:

```powershell
docker --version
docker compose version
```

## 2. Environment variables

```powershell
Copy-Item .env.example .env
```

Set at least `DJANGO_SECRET_KEY`, `POSTGRES_*`, `CELERY_*`, `EMAIL_*`,
`CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`. No real secrets are committed.

## 3. Start PostgreSQL (and Redis)

```powershell
docker compose up -d db redis
```

## 4. Run migrations

```powershell
docker compose up -d --build
docker compose exec web python manage.py migrate
```

Local SQLite alternative:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
$env:DB_ENGINE = "sqlite"
.\.venv\Scripts\python manage.py migrate
```

## 5. Create a superuser

```powershell
docker compose exec web python manage.py createsuperuser
```

## 6. Load demo data

```powershell
docker compose exec web python manage.py seed_demo
```

Demo records are marked as demonstration data. After bulk imports run:

```powershell
docker compose exec web python manage.py rebuild_search_index
```

## 7. Run Django

```powershell
docker compose up -d web
```

Health check: `GET http://127.0.0.1:8000/health/` (deep DB+Redis probe:
`GET http://127.0.0.1:8000/health/?deep=1`)

## 8. Swagger

- Swagger UI: `http://127.0.0.1:8000/api/docs/`
- OpenAPI schema: `http://127.0.0.1:8000/api/schema/`

## 9. Run Celery

Worker and beat start with Compose:

```powershell
docker compose up -d worker beat
```

## 10. Run tests

```powershell
docker compose exec web python manage.py test
```

## 11. Backup

```powershell
docker compose exec -T db pg_dump -U pajouhnama pajouhnama > backup.sql
```

## 12. Restore

```powershell
Get-Content backup.sql | docker compose exec -T db psql -U pajouhnama pajouhnama
```

## 13. Search benchmark

```powershell
docker compose exec web python manage.py search_benchmark --rows 500 --queries 5
```

## Current status

- 154 automated tests pass on PostgreSQL 17, SQLite and inside Docker
  (including 50 product scenarios and 14 security tests).
- OpenAPI generation reports 0 errors / 0 warnings; `/api/schema/` and
  `/api/docs/` return 200.
- Full Docker Compose stack verified (db, redis, web, worker, beat).
- Authentication: JWT with rotation/blacklist, token versioning for immediate
  revocation, active-session management, logout-all, change password, account
  deletion, email verification, admin user management, and OTP login/verification
  via email and SMS (`/api/v1/auth/otp/request/`, `/api/v1/auth/otp/verify/`).

## Honest limitations

- Real email delivery requires configuring `EMAIL_*` with provider credentials;
- Real SMS delivery requires configuring `SMS_BACKEND=accounts.sms.HttpSMSBackend`
  plus `SMS_API_URL`, `SMS_API_KEY` and `SMS_SENDER`; the default
  `ConsoleSMSBackend` only logs codes.
  delivery is tested with Django's in-memory backend.
- PostgreSQL filters candidates with `pg_trgm` and pre-orders them by tier in
  the database; final exact tier verification and related-concept
  classification run in Python.
- The Next.js frontend is outside this backend's scope.

## Documentation

See `ARCHITECTURE.md`, `API-CONTRACTS.md`, `DATA-DICTIONARY.md`,
`DATABASE-ERD.md`, `SEARCH-ENGINE.md`, `ELIGIBILITY-ENGINE.md`, `SECURITY.md`,
`MIGRATION-PLAN.md`, `DATABASE-OPERATIONS.md`, `BACKGROUND-JOBS.md`,
`TEST-REPORT.md`, `DEFERRED-FEATURES.md`, `PROJECT-STATUS.md`,
`BACKEND-AUDIT.md` and `CHANGELOG.md`.
