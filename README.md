# PajouhNama | پژوه‌نما

Bilingual (FA/EN) research discovery platform. Next.js 16 frontend + Django REST backend.

## Prerequisites

- Node.js ≥ 20.9 (tested with 25.5)
- Python 3.12 (backend)
- PostgreSQL + Redis via Docker Compose (or SQLite for local dev)

## Frontend

```sh
npm ci
npm run dev          # http://localhost:3000/fa
npm run typecheck
npm run lint
npm run build
npm start
```

Environment:

```sh
# .env.local
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Server components read `API_BASE_URL` (falls back to `NEXT_PUBLIC_API_BASE_URL`).

## Backend

```powershell
cd pajouhnama-backend
Copy-Item .env.example .env
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
$env:DB_ENGINE = "sqlite"
.\.venv\Scripts\python manage.py migrate
.\.venv\Scripts\python manage.py createsuperuser
.\.venv\Scripts\python manage.py runserver
```

Docker:

```powershell
docker compose up -d --build
docker compose exec web python manage.py migrate
```

Tests:

```powershell
$env:DB_ENGINE = "sqlite"
.\.venv\Scripts\python manage.py test
```

API docs: `/api/docs/` (Swagger), `/api/schema/` (OpenAPI).
Django Admin: `/admin/`. Dedicated Next.js management panel (`/[lang]/management`) is planned.

## Project docs

- `DEVELOPMENT-CHECKLIST.md` — master progress tracker
- `docs/IMPLEMENTATION-AUDIT.md` — Phase 0 audit
- `docs/DESIGN-SYSTEM.md` — design tokens & palette
- `docs/ROUTES.md` — route map
- `docs/QA-REPORT.md` — verification results
- `pajouhnama-backend/` — backend docs (`API-CONTRACTS.md`, `ARCHITECTURE.md`, …)
