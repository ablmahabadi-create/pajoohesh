# PajouhNama — Project Status

- **BRAND-01**: IN PROGRESS — Initial branding changes are present; comprehensive audit and verification remain. See `docs/BRANDING-AUDIT.md`.
- **Current Cycle**: Development Cycle 2 — R01–R15 all DONE
- **Current Phase**: R15 — DONE (Search Scope & Workspace Data Portability, 2026-12-27)
- **Current Task**: No open phase; see `qa/r15/REPORT.md` for the latest verification and remaining gaps.
- **Last Verified Phase**: R15 (2026-12-27) — `python manage.py check` PASS; `python manage.py test` PASS (216 tests, SQLite); `python manage.py spectacular` 0 errors; `npm run typecheck` PASS; ESLint on changed files PASS; `npm run build` PASS; real Chrome smoke (`qa/r15/workspace-data.mjs`) PASS for conferences-only search, JSON export, import preview/apply, workspace note visibility and deletion request, with no page errors; earlier browser E2E (`qa/r14/admin-mutations.mjs`) and admin smoke (`qa/r12/admin-smoke.mjs`) PASS on the local dev servers.

## Completed work

- R01–R09: frontend recovery, design tokens, homepage/navigation, discovery/search, atlas, authentication/backend stabilization, workspace, scientific conferences, public pages and forms. Details in `DEVELOPMENT-CHECKLIST.md`.
- R10–R13: admin visual redesign, content management, editorial workflow/import/inbox/audit, user/role management and dashboard analytics.
- R14: role-aware admin access for all staff roles (Super Admin, Admin, Editor, Reviewer, Source Manager, Support) with capability-based navigation and actions; real Chrome E2E for admin mutations and role access (`qa/r14/REPORT.md`).
- R15: conferences-only scope in the search filter panel; saved conferences and conference-linked rows in personal export/import (preview, merge, replace, ownership checks); workspace settings data panel for JSON/CSV/ICS export, JSON import preview/apply and data deletion request (`qa/r15/REPORT.md`).

## Partially implemented / remaining gaps

- PostgreSQL concurrency for draft locking (`select_for_update`) is not tested: Docker daemon and local PostgreSQL are unavailable; tests and browser runs use SQLite.
- Personal import covers notes, tasks, saved searches, folders, folder items, reminders, calendar events and saved conferences. Exported saved opportunities, alert rules, watchlists, notifications, comparison states, search history and recommendation feedback are export-only (not imported).
- Workspace `/me/*` viewsets have no filter backends; workspace lists filter/sort client-side.
- Public content pages are static copy; legal texts need qualified legal review before being treated as final.
- Recommendation feedback API has no UI surface yet.
- `SiteShell` (login, needs list, legacy shells) keeps its own 4-link header; its footer carries the public-links row.

## Environment notes

- Browser tests use real Chrome via `playwright-core`: `qa/r12/admin-smoke.mjs`, `qa/r14/admin-mutations.mjs`, `qa/r15/workspace-data.mjs`.
- R14 and R15 seed/cleanup scripts (`qa/r14/e2e_setup.py`, `qa/r15/e2e_setup.py`) remove their temporary records after each run.
- Backend must run with `DB_ENGINE=sqlite` locally because `.env` points PostgreSQL at an unreachable `db` host.

## Last successful build

- `npm run build` PASS (Next.js 16.4.6, 2026-12-27)
- `python manage.py test` — 216 tests OK (SQLite, 2026-12-27)

## Next action

- No open phase. Optional next work: run PostgreSQL concurrency verification in an environment with Docker/PostgreSQL, and extend import coverage to the remaining export-only sections if needed.
