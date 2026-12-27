# R15 — Search Scope & Workspace Data Portability (2026-12-27)

R15 was not defined in the original roadmap (which ended at R14). It was added to close the remaining gaps recorded after R14: the search filter panel had no conferences-only scope, workspace export/import did not include saved conferences or conference-linked rows, the export/import/deletion endpoints had no UI in the workspace settings, and the docs still listed stale known issues.

## Changes

- Search scope: `FilterPanel` and `SEARCH_COLLECTION_VALUES` now include «همایش‌های علمی / Scientific conferences» (`collection_type=conferences`); the active-filter chip and search page description cover conferences too.
- Backend export: `/me/export/` (JSON and CSV ZIP) now includes `saved_conferences` (saved `UserConferenceState` rows); folder items, notes, tasks, reminders and calendar events already carry their `conference` link in the export.
- Backend import: `/me/import/` now accepts `conference` on notes, tasks, reminders and calendar events, plus two new sections:
  - `saved_conferences`: saves/updates a conference state for the user (skips duplicates by conference, uses `preview`/`mode` rules).
  - `folder_items`: links a folder to one conference or opportunity. A folder id created in the same payload is resolved after folders are created; a folder owned by another user or missing from both the payload and the workspace is rejected and rolls back the whole atomic import.
  - Replace mode also deletes the user's saved conferences (folder items cascade with folders).
- Workspace settings UI: new `DataPrivacyClient` panel with:
  - JSON, CSV (ZIP) and ICS downloads from `/me/export/`.
  - JSON file import with preview counts, merge/replace apply, normalized to the accepted import fields (export-only sections and metadata are ignored).
  - Data deletion request with optional reason and tracking code from `/me/data-deletion/` (records a request only; no immediate deletion).
- Session fixes found by the real browser smoke:
  - `refreshAccessToken` is deduplicated so concurrent callers on page load share one request; previously the rotating refresh token made the second request fail with 401 and the workspace could show the sign-in gate after a full reload.
  - `useSignedIn` and `useSession` start from a deterministic signed-out/loading state and resolve after mount, fixing a hydration mismatch (`sessionStorage` read during initial render).

## Verification

| Check | Result | Evidence |
|---|---|---|
| `python manage.py test` (SQLite) | 216 tests OK (4 new data-transfer tests) | `qa/r15/backend-tests.log` |
| `python manage.py check` | no issues | terminal output |
| `python manage.py spectacular` | 0 errors, 27 warnings | `schema.yaml` regenerated |
| `npm run typecheck` | PASS | terminal output |
| ESLint changed files | PASS | terminal output |
| `npm run build` | PASS | terminal output |
| Browser smoke `qa/r15/workspace-data.mjs` | PASS (5 checks, no page errors) | `qa/r15/workspace-data.log` |
| Regression `qa/r14/admin-mutations.mjs` / `qa/r12/admin-smoke.mjs` | PASS in R14 / re-checked | see R14 and R12 reports |

Browser smoke details (real Chrome, Next dev server :3000, Django on SQLite :8000, dev test user `testuser`):

1. Search `/fa/search?q=R15SearchToken`: choosing the conferences scope in the filter panel updates the URL to `collection_type=conferences`, shows the seeded published conference and its active chip.
2. Settings: JSON export downloads `pajouhnama-export.json` and the file contains `notes`, `folders`, `saved_conferences`, `folder_items`, `calendar_events`.
3. Import: a JSON file with a note linked to the conference and a saved conference entry shows preview counts (`would_create: 1` for both) and applies successfully.
4. Workspace notes page shows the imported note.
5. Data deletion request records a tracking code.

Temporary records (seeded conference `R15SearchToken همایش آزمون`, note `R15 Import …`, saved conference state, folder items, deletion-request audit rows with reason `R15 smoke cleanup`) were removed by `qa/r15/e2e_setup.py cleanup`; leftovers verified as 0.

## Remaining gaps

- PostgreSQL concurrency for draft locking (`select_for_update`) is still not tested: Docker daemon is not running and no local PostgreSQL is installed.
- Import covers notes, tasks, saved searches, folders, folder items, reminders, calendar events and saved conferences; exported saved opportunities, alert rules, watchlists, notifications, comparison states, search history and recommendation feedback are export-only.
- Browser smoke used the local SQLite dev database and the dev test user; it was not run on PostgreSQL or in production mode.
