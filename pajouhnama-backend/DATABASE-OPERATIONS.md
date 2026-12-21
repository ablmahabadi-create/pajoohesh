# Database operations

## Environments

- **Development**: PostgreSQL 17 in Docker (host port `5433`) or SQLite via
  `DB_ENGINE=sqlite`.
- **Production**: PostgreSQL with credentials supplied through environment
  variables (`POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`,
  `POSTGRES_HOST`, `POSTGRES_PORT`).

## Migrations

```powershell
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py makemigrations --check
```

## Backup and restore (PostgreSQL)

```powershell
# Backup
docker exec <pg-container> pg_dump -U <user> <db> > backup.sql

# Restore into a fresh database
docker exec -i <pg-container> psql -U <user> <db> < backup.sql
```

Take a backup before any migration that changes existing data. Test migrations
on a copy first. Do not run `flush`, `reset`, or `DROP DATABASE` against real
data without explicit approval.

## Search index maintenance

Search text is refreshed automatically by signals and `save()`. To rebuild all
records:

```powershell
.\.venv\Scripts\python.exe manage.py rebuild_search_index
```

PostgreSQL uses `pg_trgm` GIN indexes (migration `search.0002_trigram_search_indexes`).

## Health check

`GET /health/` runs `SELECT 1` against the database and returns
`{"status": "ok", "database": "<vendor>"}`.

## Docker

`docker-compose.yml` defines PostgreSQL, Redis, the Django app, Celery worker
and Celery beat. See `DOCKER-STATUS-fa.md` for the current build limitation.
