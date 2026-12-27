# PajouhNama — Development Checklist

Master progress tracker for **Development Cycle 2**. Status: `[ ]` todo · `[~]` in progress · `[x]` done & tested · `[!]` blocked.

> Cycle 1 (P00–P13) was superseded by the Development Cycle 2 roadmap (R01–R15). The old Phase 3/4 homepage redesign was reverted per user request; the approved original homepage is preserved. Details of P00–P13 remain in git history and `docs/IMPLEMENTATION-AUDIT.md`.

## Summary

- R01 Frontend Recovery & Audit — DONE (7 tasks)
- R02 Design Tokens & CSS Consolidation — DONE (3 tasks)
- R03 Homepage Data, Navigation & QA — DONE (3 tasks)
- R04 Search & Opportunity Discovery — DONE (3 tasks)
- R05 Atlas & Research Discovery — DONE (3 tasks)
- R06 Authentication & Backend Stabilization — DONE (5 tasks)
- R07 Researcher Workspace — DONE (16 tasks)
- R08 Scientific Conferences Module — DONE (12 tasks)
- R09 Public Pages & API Completion — DONE (4 tasks)
- R10 Admin Visual Redesign — DONE
- R11 Admin Content Management — DONE
- R12 Editorial Workflow & Data Management — DONE
- R13 Users, Permissions & Analytics — DONE
- R14 Role-Based Admin Access & End-to-End Verification — DONE
- R15 Search Scope & Workspace Data Portability — DONE

Verification at end of R09 (2026-12-24): `python manage.py test` 180 PASS · `npm run typecheck` / `npx eslint .` / `npm run build` PASS · built-server SSR + real form POST smoke PASS · `python manage.py test` at R08: 175 PASS; previous R08 verification: `npm run typecheck` PASS · `npx eslint .` PASS (0 errors) · `npm run build` PASS · `python manage.py check` PASS · `python manage.py test` 175 tests PASS. Browser E2E blocked (no Chrome; `CHROME_PATH` unset). UI/UX Pro Max skill unavailable in this environment; R08 followed `docs/DESIGN-SYSTEM.md`.

## R01 — Frontend Recovery & Verified Audit

- [x] R01-T01 Remove broken duplicate route files (`react-router-dom` imports) and leftover files
- [x] R01-T02 Complete bilingual search page (`/[lang]/search`) on real `GET /search/`
- [x] R01-T03 Handle all login modes (`login`, `register`, `otp`, `reset`) in `LoginForm`
- [x] R01-T04 Fix `OpportunityCard` organization rendering and lint purity error
- [x] R01-T05 Write `docs/ACTUAL-PROJECT-AUDIT.md`, `docs/FEATURE-MATRIX.md`, `docs/API-COVERAGE.md`, `docs/ROUTES.md`
- [x] R01-T06 Baseline + post-fix checks: typecheck, lint, build, HTTP smoke
  - Evidence: `docs/ACTUAL-PROJECT-AUDIT.md` §6; `npm run typecheck`/`lint`/`build` PASS; HTTP smoke 200 on core routes
- [x] R01-T07 Keep homepage visual design unchanged

## R02 — Design Tokens & CSS Consolidation

- [x] R02-T01 Remove conflicting theme stylesheets (`daybreak.css`, `mechanical.css`, dead `fig.css`) and port `.atlas-source`
- [x] R02-T02 Define full semantic token set in `globals.css` (colors, type, spacing, radius, elevation, motion, z-index)
- [x] R02-T03 Replace undefined classes/inline styles on 8 pages; visual QA 375–1920, fa/en, light/dark
  - Evidence: `docs/ACTUAL-PROJECT-AUDIT.md` §8; `docs/QA-REPORT.md`; 29 screenshots

## R03 — Homepage Data, Navigation & QA

- [x] R03-T01 Homepage featured opportunities from `GET /opportunities/?page_size=3` with four honest states; mock data removed from production paths
- [x] R03-T02 Six-item menu, desktop dropdowns, mobile drawer/accordion, focus trap, footer real groups, language switch preserves path/query
- [x] R03-T03 QA screenshots and no horizontal overflow 375–1920
  - Evidence: `qa/r03/`; `docs/ROUTES.md`; 30 header/footer/goal URLs HTTP 200

## R04 — Search & Opportunity Discovery

- [x] R04-T01 Opportunities list/detail/advanced: filters, pagination, URL state, skeletons, error/retry, real 404
- [x] R04-T02 Facets/suggestions/eligibility: `/search/facets/`, `/search/suggestions/`, `/opportunities-facets/`, `POST /eligibility/check/`, save/compare/share, save search
- [x] R04-T03 Bilingual search page + same-origin `/api/v1/*` proxy with trailing-slash handling
  - Evidence: live backend verification recorded in git commits `3064ab8`, `6a202d7`, `f18a26b`, `670b9ef`

## R05 — Atlas & Research Discovery

- [x] R05-T01 Interactive atlas page with real globe engine: country search/selection/highlight/hover/zoom/reset/fullscreen/touch, DPR/context-lost cleanup
- [x] R05-T02 Atlas lists: countries, organizations, disciplines, programs
- [x] R05-T03 Country/organization/need detail pages on real API; ResearchNeed type aligned with serializer
  - Evidence: commit `7a7e2cb`; `npm run build` PASS

## R06 — Authentication & Backend Stabilization

- [x] R06-T01 Remove development quick-login routes and stale opportunity URL entries
- [x] R06-T02 Backend check passes; login accepts email or username; role-group test setup aligned
- [x] R06-T03 Backend test suite green (154 tests at R06)
- [x] R06-T04 Frontend session validation via `/auth/me/`
- [x] R06-T05 Profile, settings, security, phone/email verification, password-reset pages connected to real APIs
  - Evidence: commit `9041827`; Django check PASS; backend tests PASS

## R07 — Researcher Workspace

- [x] R07-T01 Typed contracts for every `/me/` resource (`workspace-types.ts`) + typed `api.me`
- [x] R07-T02 Workspace client glue (session hook, honest async states, enrichment helpers)
- [x] R07-T03 `WorkspaceShell` chrome, workspace stylesheet, shared UI primitives, bilingual choice labels
- [x] R07-T04 Dashboard on real `/me/*` data with nearest deadlines, tasks, calendar, notifications
- [x] R07-T05 Saved opportunities with enrichment, status, personal deadline, folders, expired filter, search/sort
- [x] R07-T06 Folders CRUD + per-folder items + add/move
- [x] R07-T07 Compare table (max 3) with mixed-currency guard
- [x] R07-T08 Notes full CRUD with importance/tag/next action/opportunity link
- [x] R07-T09 Planner: tasks + reminders CRUD, workflow, filters, overdue marking
- [x] R07-T10 Calendar: Jalali/Gregorian grid from `jalaali-js`, day detail, personal event creation, ICS export
- [x] R07-T11 Watchlist with real atlas target picker
- [x] R07-T12 Alert rules over saved searches
- [x] R07-T13 Saved searches run-again, activation, edit, delete
- [x] R07-T14 Notifications list, read/unread, read-all, unread badge
- [x] R07-T15 Search history with re-run links and clear-all confirm
- [x] R07-T16 Profile/settings/security inside workspace shell
  - Evidence: commits `bd420f7`..`d83ead3`; typecheck/lint/build PASS; 15 workspace routes HTTP 200; signed-out gate verified in SSR HTML

## R08 — Scientific Conferences Module

- [x] R08-T01 Backend `conferences` app: `Conference`, `ConferenceIndexing`, `ConferenceDeadlineExtension`, `ConferenceRevision`; migration `0001_initial` (non-destructive)
- [x] R08-T02 Independent timezone-aware dates (acceptance start, abstract, paper, results, final version, early/regular registration, start/end) + extension history service
- [x] R08-T03 Independent paper-acceptance / registration / event statuses; no coupling between them
- [x] R08-T04 Indexing model separates organizer claim from independently verified indexing; evidence required for verification; no fabricated ranking
- [x] R08-T05 Public API: list/detail/facets/calendar/ICS, search, filters, ordering, pagination, published-only queryset
- [x] R08-T06 Editorial API: draft CRUD, review, publish, archive, extend-deadline, revision workflow, indexing verification, permissions (Editor/Reviewer/Admin), audit logs
- [x] R08-T07 Workspace migrations: `UserConferenceState` + `/me/saved-conferences/`; conference links on folders, notes, tasks, calendar events, reminders; `CorrectionRequest.conference`
- [x] R08-T08 Search integration: published conferences in `/search/`, `/search/facets/`, `/search/suggestions/`; `collection_type=conferences`
- [x] R08-T09 Frontend list page `/[lang]/conferences`: search, filters, poster cards, grid/list view, categories (national/international/open paper/closing soon/upcoming/archive), active filters, pagination, honest states
- [x] R08-T10 Frontend detail page `/[lang]/conferences/[id]`: large poster, intro, topics, timeline + extension history, fees, contact, indexing (verified vs claim), submission conditions, organizers/sponsors, files/sources, official links, similar conferences, error report form
- [x] R08-T11 Frontend calendar `/[lang]/conferences/calendar`: real monthly events, day details, chips by kind, ICS links
- [x] R08-T12 Product connections: homepage max 3 conferences; atlas/country/organization/discipline links & cards; workspace actions (save, reminder, task, note, folder, calendar, ICS); workspace saved/calendar/planner/folders/notes conference links
  - Acceptance: national/international/online/in-person/extended/expired fixtures tested; only published public; model/permission/API/workspace/search/calendar/ICS tests pass
  - Evidence: `python manage.py test` 175 PASS (21 new conference tests); `npm run typecheck`/`lint`/`build` PASS; temporary SQLite SSR smoke HTTP 200 on list/detail/calendar (fa/en), homepage, search, workspace saved; draft hidden; scope filter and conference search verified; `schema.yaml` regenerated; API contracts, ERD, routes, feature matrix, docs updated
  - Notes: UI/UX Pro Max skill unavailable in this environment (reported); browser E2E blocked (no Chrome / `CHROME_PATH` unset); Next API proxy target resolves from `API_BASE_URL` at build time (deployment config)

## R09 — Public Pages & API Completion

- [x] R09-T01 Public pages: `/[lang]/about`, `help`, `faq`, `methodology`, `sources`, `coverage`, `privacy`, `terms`, `accessibility` on shared `ContentPage` layout; legal pages flagged as unreviewed drafts; no invented contact details, statistics, licenses or partners
- [x] R09-T02 Contribution forms: `/[lang]/submit` hub + `/[lang]/submit/[kind]` (opportunity, need, conference, source), `/[lang]/corrections` (error report + correction request), `/[lang]/contact`; multi-step validation, preview, consent, duplicate guard, real server errors, tracking code and status lookup; new `RecordSuggestion` backend model + `/submissions/record-suggestions/` + tracking + editorial review (migration `0003`)
- [x] R09-T03 Footer/navigation public links in main header/footer and `SiteShell`; legacy `/guide` → `/help`; dead nested button in admin users replaced; stale demo copy in `WorkspaceGate` fixed; real HTTP 404 verified for unknown routes and missing records
- [x] R09-T04 Data-connection audit and docs: `docs/FRONTEND-COVERAGE.md` created; `FEATURE-MATRIX`, `API-COVERAGE`, `ROUTES`, backend contracts/ERD/changelog/status, `schema.yaml` updated
  - Evidence: `python manage.py check` PASS; `python manage.py test` 180 PASS (6 submissions tests including 5 new); `npm run typecheck` PASS; `npx eslint .` PASS (0 errors, 6 pre-existing warnings); `npm run build` PASS; live built server with temporary SQLite: all 10 content pages, sources, coverage, contact, corrections, submit hub and four forms HTTP 200 in fa/en; 404 checks (`/fa/totally-unknown`, `/fa/privacy-policy`, `/fa/submit/bad`, missing conference/opportunity) return 404; public sources only; coverage counts match seed; real POSTs through Next proxy 201 + tracking GET 200 for contact, opportunity suggestion, record suggestion and correction
  - Notes: UI/UX Pro Max skill unavailable in this environment (reported); browser interaction and visual QA not run (no Chrome, `CHROME_PATH` unset)

## R10 — Admin Visual Redesign

- [x] R10-T01 Redesign admin shell, login and dashboard
- [x] R10-T02 Redesign users, audit, sessions, profile pages
- [x] R10-T03 Visual QA of admin pages
  - Evidence (2026-12-27): `qa/r12/admin-smoke.mjs` with real Chrome, Next dev server and Django on SQLite: login, dashboard, theme cycle and all 9 admin routes at fa/1280, fa/390 (mobile menu) and en/1280; no page errors, no horizontal overflow; screenshots in `qa/r12/`. Sidebar contrast fixed (global `spatial.css` header rule overrode the admin header background).

## R11 — Admin Content Management

- [x] R11-T01 CRUD for opportunities and related entities (including conferences)
- [x] R11-T02 Handle conflicts (409/If-Match) and validation errors
- [x] R11-T03 Verify admin permissions on every action
  - Evidence: `common/test_drafts.py` and `common/test_editorial_panel.py` (draft lifecycle, 409 on stale `If-Match`, 403/405 for non-admin deletes, role matrix for Editor/Reviewer/Source Manager/Support, import permissions); status-specific error messages in `src/components/admin/Editorial.tsx`; list refresh after save/action in `Records.tsx`.

## R12 — Editorial Workflow & Data Management

- [x] R12-T01 Editorial queue, revisions review, publish flow
- [x] R12-T02 Import batches and rollback
- [x] R12-T03 Submissions/corrections triage and audit log views
  - Evidence: full backend suite `python manage.py test` 211 tests OK (SQLite, 2026-12-27); browser smoke opens content form, queue, imports, inbox, audit with date filters and CSV/JSON export (HTTP 200) in `qa/r12/`; full log `qa/r12/backend-tests.log`. Reviewer role can now list/read the editorial queue and review revisions; writes stay with Editor/Admin. Remaining gap: PostgreSQL concurrency test and browser-driven mutations were not run.

## R13 — Users, Permissions & Analytics

- [x] R13-T01 User management and role controls
- [x] R13-T02 Audit log filtering and export
- [x] R13-T03 Dashboard analytics from real data

## BRAND-01 — Complete Gitira Rebranding

IN PROGRESS: initial runtime branding and backend messages updated; full audit, migration analysis, documentation and visual verification remain. See `docs/BRANDING-AUDIT.md`.

## R14 — Role-Based Admin Access & End-to-End Verification

- [x] R14-T01 Role-aware admin entry, navigation and capability-based controls
- [x] R14-T02 Real browser E2E for admin mutations and role permissions
- [x] R14-T03 Final regression checks and documentation
  - Evidence (2026-12-27): `/auth/me/` now returns `roles` and `is_superuser`; the admin shell admits all staff roles (Super Admin, Admin, Editor, Reviewer, Source Manager, Support) and redirects each role to its landing page; nav links and action buttons follow backend permissions (reviewers can review but not publish/delete drafts, editors can edit/publish/import, source managers see only sources, support sees only profile/sessions). `qa/r14/admin-mutations.mjs` passed every flow in real Chrome against the local dev servers: user create/edit/roles/status, conference create → approve → publish → revision approve + publish → archive, import preview/apply/rollback, correction triage, audit log event, and role/denial checks; temporary records were removed by `qa/r14/e2e_setup.py cleanup`. Also fixed the admin email login payload (`username` field) and the audit filter request race. Full backend suite: 212 tests OK (`qa/r14/backend-tests.log`). Remaining gap: PostgreSQL concurrency still not tested (Docker daemon unavailable).

## R15 — Search Scope & Workspace Data Portability

- [x] R15-T01 Conferences-only scope in the search filter panel
- [x] R15-T02 Saved conferences and conference-linked rows in personal export/import (preview, merge, replace, ownership checks)
- [x] R15-T03 Workspace data and privacy panel: JSON/CSV/ICS export, JSON import preview/apply, deletion request
  - Evidence (2026-12-27): search filter panel now offers «همایش‌های علمی / Scientific conferences» (`collection_type=conferences`) with an active-filter chip and updated page copy. `/me/export/` adds `saved_conferences`; `/me/import/` accepts `conference` links on notes, tasks, reminders and calendar events, plus `saved_conferences` and `folder_items` (new folder ids from the same payload are resolved, foreign folders are rejected and roll back the import, replace mode clears saved conferences and folder items). Workspace settings now has an export/import/deletion panel wired to the real endpoints. Real Chrome smoke (`qa/r15/workspace-data.mjs`, test data cleaned by `qa/r15/e2e_setup.py cleanup`) passed: conferences-only search result, JSON export download, import preview/apply, imported note visible in workspace, deletion request tracking code, with no page errors. Also fixed a real page-load bug found by the smoke: concurrent refresh-token rotation raced and hydration read sessionStorage before mount; refresh is now deduplicated and session state resolves after mount. Full backend suite: 216 tests OK (`qa/r15/backend-tests.log`); `schema.yaml` regenerated with 0 errors. Remaining gap: PostgreSQL concurrency test still not run (Docker unavailable); import covers workspace sections but not saved opportunities, alert rules, watchlists, notifications, comparison states, search history or recommendation feedback (export-only).
