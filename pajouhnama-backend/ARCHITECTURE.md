# Architecture

PajouhNama is a Django 6 + Django REST Framework backend for a bilingual
(Persian/English) research-opportunity platform. It is a modular monolith:
each domain is a Django app under `pajouhnama-backend/`.

## Layers

- **Config** (`config/`): settings (`settings/base.py`, `dev.py`, `prod.py`),
  URL routing (`config/api.py`, `config/urls.py`), Celery (`config/celery.py`).
- **Domain apps**:
  - `opportunities` — opportunities, dates, financial fields, eligibility engine,
    deduplication, editorial workflow.
  - `research_needs` — independent research needs (separate from opportunities).
  - `programs` — research programs, rounds, topics, funded projects.
  - `organizations` — organizations and role assignments.
  - `geography` — countries.
  - `disciplines` — hierarchical disciplines.
  - `sources` — sources, documents, evidence, translations.
  - `search` — bilingual search engine, glossary, facets, suggestions.
  - `accounts` — user profile/preferences, JWT auth, registration, password reset.
  - `workspace` — personal workspace (saved items, folders, notes, tasks,
    calendar, reminders, saved searches, alerts, notifications, watchlists,
    history, comparisons, feedback) plus export/import and legacy migration.
  - `submissions` — user suggestions, correction requests, contact messages.
  - `audit` — audit log and middleware.
- **Common** (`common/`): choices, clock, money, normalization, permissions,
  throttling, pagination, exceptions, validators, management commands.

## Key design decisions

- **UUID primary keys** for `Opportunity`, `ResearchNeed`, `ResearchProgram`
  and workspace items; integer PKs elsewhere.
- **Separation of public data and personal data**: personal state lives in
  `workspace`/`accounts` and never writes into public opportunity tables.
- **Editorial workflow**: public records are only visible when
  `publication_status = published`. Publishing requires a completed review.
  Editing invalidates review; published records cannot be edited directly.
- **Bilingual search**: normalization + glossary expansion + deterministic
  ranking tiers (see `SEARCH-ENGINE.md`).
- **Eligibility engine**: rule-based, never returns a definitive "eligible"
  verdict (see `ELIGIBILITY-ENGINE.md`).
- **Money**: `Decimal` only, real zero distinct from unknown, no implicit FX
  (see `common/money.py`).
- **Time**: all "now" lookups go through `common/clock.py` so tests can freeze
  time and relative fixtures never expire.
- **Background jobs**: Celery tasks in `workspace/tasks.py`; `CELERY_TASK_ALWAYS_EAGER=1`
  by default for local development (see `BACKGROUND-JOBS.md`).

## Request flow

1. `config/urls.py` mounts `/api/v1/` via `config/api.py`.
2. DRF authentication (`JWTAuthentication`) and permissions run.
3. Views delegate domain logic to services/engines (`opportunities/services.py`,
   `opportunities/eligibility.py`, `search/engine.py`, `workspace/alerts.py`,
   `workspace/data_transfer.py`).
4. Audit middleware records sensitive operations.
5. Errors are normalized by `common/exceptions.py` into a single error envelope.

## Dependencies

- Django, Django REST Framework, `djangorestframework-simplejwt`,
  `django-filter`, `drf-spectacular`, `django-cors-headers`, `celery`, `redis`.
- PostgreSQL 17 (production/development via Docker) and SQLite (fallback).
