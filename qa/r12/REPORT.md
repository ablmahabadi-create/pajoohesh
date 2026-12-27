# R10–R12 completion verification (2026-12-27)

Scope: admin visual design (R10), admin content management (R11), editorial workflow and data management (R12), plus the R13 fixes from the same day.

## Changes verified

- Admin shell: navy sidebar contrast fixed (the global `spatial.css` rule `header:not(.detail-hero)` overrode the sidebar background), brand renamed to پژوه‌نما / PajouhNama, theme cycle button (system/light/dark, stored in `atlas-theme`), mobile menu disclosure, responsive toolbar.
- Users: list, search, pagination, create-user form with roles, detail page with profile edit, role checkboxes, activate/deactivate.
- Audit log: action/search filters, from/to date filters, CSV/JSON export (`export_format`; `format` is reserved by DRF).
- Dashboard: totals from `/admin/dashboard/analytics/` (users, active users, opportunities, conferences, research needs, organizations, audit logs) and submissions count.
- Editorial forms (`Editorial.tsx`, `Records.tsx`): status-specific errors for 400/401/403/404/409/5xx, list refresh after save/actions, queue/revision/publish/archive/draft operations intact.
- Permissions: Reviewer can now list/retrieve the editorial queue and review revisions; writes still require Editor/Admin; action-level admin overrides (`delete_draft`, candidate source) still enforced via `super().get_permissions()`.
- Backend tests: replaced failing/stale assertions in `common/test_drafts.py` (delete goes through `/draft/`), added role matrix and import permission tests in `common/test_editorial_panel.py`.

## Results

| Check | Result | Evidence |
|---|---|---|
| `python manage.py check` (SQLite) | PASS | terminal output |
| `python manage.py test` (SQLite) | 211 tests OK, 80.0s | `qa/r12/backend-tests.log` |
| `python manage.py spectacular` | 0 errors, 27 warnings (6 unique) | terminal output |
| `npm run typecheck` | PASS | terminal output |
| ESLint on changed admin files | PASS (0 problems) | terminal output |
| `npm run build` | PASS | terminal output |
| Browser smoke (Chrome + Playwright) | PASS: fa 1280x900, fa 390x844, en 1280x900 | `qa/r12/admin-smoke.mjs`, `admin-smoke.log`, screenshots |

Browser smoke covers: dev admin login on `/fa|en/admin/login`, dashboard, theme cycle, all 9 admin routes, mobile menu on 390px, user create form open/close, content add-form field load, audit date inputs, CSV and JSON export HTTP 200. It is read-only (no save/delete against real data).

## Remaining gaps (honest)

- PostgreSQL concurrency for draft locking (`select_for_update`) was not tested; SQLite test DB was used.
- Browser verification did not perform real mutations (create/update/publish/import/rollback) against the dev database; those paths are covered by the backend test suite and earlier HTTP checks.
- The admin console UI admits Admin/Super Admin accounts only (shell gate on `/admin/users/`); Editor/Reviewer roles work at the API level.
- Full `npx eslint .` and the public browser suite were not re-run for this change; only the changed admin files and the admin smoke were checked.
