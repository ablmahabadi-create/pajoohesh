# Deferred features

Per spec §29, these are designed for future extension but are intentionally not
enabled without explicit authorization and infrastructure:

- Official NAN integration and other external source APIs.
- Web crawling / scraping.
- OCR and PDF processing.
- AI translation.
- Semantic search and `pgvector` embeddings.
- Resume analysis and AI recommendations.
- Browser push, payment gateway, subscriptions. (SMS delivery is now wired for
  OTP via the pluggable `accounts.sms` backend; provider credentials are
  configured through `SMS_*` env vars.)
- University team workspace and organization portal.
- Automated proposal submission.
- Global research project archive.

## Extension points

- `sources` models (Source, Document, EvidenceItem, Translation) and the
  `SourceStatus`/`AccessStatus` fields provide hooks for future connectors.
- `search/glossary.py` and `search/engine.py` isolate expansion/ranking so a
  semantic backend can be added behind the same interface.
- `workspace/alerts.py` and `workspace/tasks.py` isolate notification delivery
  so email/SMS/push channels can be added.
- `config/settings/base.py` reads broker, email and database settings from
  environment variables.

No fake API keys, tokens or credentials are created anywhere in the codebase.

## Known implementation gaps (not deferred by design)

- Production email provider credentials (SMTP settings are fully wired and
  env-driven; no real provider credentials are configured in this environment).
- Production SMS gateway credentials (the `HttpSMSBackend` is wired and
  env-driven; no real provider credentials are configured in this environment).
- Fully database-side search ranking: PostgreSQL filters with `pg_trgm` and
  pre-orders candidates by tier in the database, but final exact tier
  verification and related-concept classification run in Python.

Previously listed gaps that are now implemented and tested: optimistic
concurrency control, management CSV/JSON batch import with per-row reports and
rollback, the editorial revision workflow for published records, and search
load benchmarking (`manage.py search_benchmark`).
