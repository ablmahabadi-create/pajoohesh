# R14 — Role-Based Admin Access & End-to-End Verification (2026-12-27)

R14 was not defined in the original roadmap (which ended at R13). It was added as the closing phase: make the admin console usable by all staff roles according to backend permissions, then verify real mutations and role access in a real browser.

## Changes

- Backend: `UserSerializer` (used by `/auth/me/` and login) now returns `roles` (group names) and `is_superuser`; test added in `accounts/test_admin_views.py`. `schema.yaml` regenerated (0 errors).
- `src/lib/admin-roles.ts`: single capability map for staff roles (Super Admin, Admin, Editor, Reviewer, Source Manager, Support): admin area, content editing, review, publish, delete draft, source management, imports, inbox, landing page.
- `src/lib/admin-session.ts`: `fetchStaffIdentity()` calls `/auth/me/` and admits any staff role; `checkAdminAccess` (Admin-only probe) removed.
- `src/components/admin/AdminShell.tsx` + `AdminAccessContext.tsx`: gate on staff identity, role-filtered navigation, automatic redirect to the role landing page, capability context for pages.
- `src/components/admin/LoginPageClient.tsx`: staff identity check after login; fixed the normal admin login payload (`username: email` instead of `email`) and error message.
- `src/components/admin/Records.tsx`: resource choices and action buttons follow capabilities (reviewers cannot publish or delete drafts, editors cannot see sources or delete drafts, source managers see only sources, support sees only profile/sessions).
- `src/components/admin/Editorial.tsx`: removed the Admin-only pre-check so backend permissions decide writes.
- `src/app/[lang]/admin/audit/page.tsx`: ignore stale responses in the audit filter (fixes a race where the unfiltered response overwrote filtered results).
- `qa/r14/e2e_setup.py`: seeds temporary role accounts and a reviewer draft, and removes all temporary test records afterwards.
- `qa/r14/admin-mutations.mjs`: Playwright browser E2E for mutations and role access.

## Results

`qa/r14/admin-mutations.log` — all PASS in real Chrome against the Next dev server (:3000) and Django on SQLite (:8000):

- Admin: dev login; create user, edit profile, add role, deactivate/activate; create conference draft → approve → publish → propose revision → approve revision → publish revision → archive; import preview → apply → rollback; public correction → triage approve; audit log shows the new `admin:user_created` event.
- Reviewer: lands on `/fa/admin/queue`, can open and approve a draft, has no Publish or Delete draft buttons, no admin nav.
- Editor: lands on `/fa/admin/content`, creates/reviews/publishes a conference, has no Users/Audit/Dashboard nav and no Delete draft button, no Sources option.
- Source Manager: lands on content with only the Sources resource.
- Support: lands on profile with only Profile and Sessions.
- Plain user: admin login is refused with a message and no panel is rendered.

Regression and checks:

| Check | Result | Evidence |
|---|---|---|
| `python manage.py test` (SQLite) | 212 tests OK | `qa/r14/backend-tests.log` |
| `python manage.py spectacular` | 0 errors | terminal output |
| `npm run typecheck` | PASS | terminal output |
| ESLint changed admin files | PASS | terminal output |
| `npm run build` | PASS | terminal output |
| `qa/r12/admin-smoke.mjs` (fa 1280, fa 390, en 1280) | PASS | `qa/r12/admin-smoke.log` updated |

Temporary E2E users/records were deleted by `qa/r14/e2e_setup.py cleanup` (prefixes `e2e_`, `E2E-`, `e2e-import-`, plus recorded batch ids and correction tracking ids). Audit log entries produced by the test actions remain in the local dev database.

## Remaining gaps

- PostgreSQL concurrency for draft locking (`select_for_update`) is still not tested: Docker daemon is not running and no local PostgreSQL is installed.
- Browser E2E ran against the local SQLite dev database and cleaned up test records; it was not run on PostgreSQL or in production mode.
- Browser E2E covers Persian UI for role flows; English admin routes were checked by `qa/r12/admin-smoke.mjs`.
