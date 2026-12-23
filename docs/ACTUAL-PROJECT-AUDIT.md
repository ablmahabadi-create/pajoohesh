# Actual Project Audit — Development Cycle 2

Date: 2026-12-23
Phase: R01 — Frontend Recovery & Verified Project Audit

## 1. Repository State

- Checked out chat branch from `origin/main` at commit `f900ed5` («R04/R05: Search UX, opportunities pages, advanced search, quick login endpoints»).
- Working tree was clean; no uncommitted user changes.
- Stack: Next.js 16.4.6 (App Router), React 19, TypeScript 5.9, Django backend under `pajouhnama-backend/`.

## 2. Baseline Before R01 Fixes

| Check | Result |
|---|---|
| `npm ci` | PASS |
| `npm run typecheck` | FAIL — 27 errors in `src/app/[lang]/opportunities/[id]/[slug].tsx` |
| `npm run lint` | FAIL — 21 errors, 5 warnings |
| `npm run build` | FAIL — «Failed to type check» |
| `npm run test:browser` | NOT RUN — no Chrome/Chromium binary (`CHROME_PATH` unset) |

## 3. Verified Defects Found

1. **Broken duplicate route files** introduced by commit `f900ed5`, all using `react-router-dom` (not installed) and undefined variables:
   - `src/app/[lang]/opportunities/[id]/[slug].tsx` (conflicted with `[slug]/page.tsx`, 27 TS errors)
   - `src/app/[lang]/opportunities.tsx` (conflicted with `opportunities/` folder)
   - `src/app/[lang]/search.tsx` (conflicted with `search/` folder)
   - `src/app/[lang]/opportunities/advanced.tsx` (conflicted with `advanced/` folder)
2. **Truncated search page**: `src/app/[lang]/search/page.tsx` had only metadata and no Default Export.
3. **LoginForm ignored `mode`**: `void mode;` and only password login was rendered.
4. **Type mismatch** in `src/components/opportunity-card.tsx`: treated `organization_names` objects as strings.
5. **Lint error** in `src/app/[lang]/opportunities/page.tsx`: `Date.now()` called during render instead of existing `deadlineWithin()` helper.
6. **Leftover files**: `src/components/admin/LoginPageClient.tsx.orig` and `temp.txt`.
7. **Documentation gaps**: `PROJECT-STATUS.md` was empty; `DEVELOPMENT-CHECKLIST.md` had no Development Cycle 2; audit/feature/API docs were incomplete or contradicted the code.
8. **Missing routes referenced by links**: `/[lang]/submit`, `/about`, `/help`, `/faq`, `/privacy`, `/terms`, etc. (scheduled R09).

## 4. Backend Observations (recorded for R06)

- `pajouhnama-backend/config/urls.py` imports `.quick_login`; the file in `config/` is `quick_login_views.py`. A second copy exists in `pajouhnama_backend/`.
- No `conferences` Django app exists.
- `pajouhnama-backend/PROJECT-STATUS.md` was modified inside commit `f900ed5`.
- Backend was studied only (not executed) in R01.

## 5. Fixes Applied in R01

- Deleted the four broken duplicate `.tsx` files, `LoginPageClient.tsx.orig`, and `temp.txt`.
- Completed `src/app/[lang]/search/page.tsx`: real bilingual search page calling `GET /search/` with query, mode, title-only scope, pagination, related count, error/empty states, and Default Export.
- Implemented `mode` handling in `LoginForm` for `login`, `register`, `otp` (email/SMS), and `reset`, wired to existing `api.auth.*` methods; `login/page.tsx` now reads `?mode=`.
- Fixed `organization_names` rendering in `OpportunityCard`.
- Used `deadlineWithin()` in the opportunities closing filter to satisfy `react-hooks/purity`.

## 6. Baseline After R01 Fixes

| Check | Result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| HTTP smoke (`next start`) | PASS — 200 on `/fa`, `/en`, `/fa/search`, `/en/search?q=test`, `/fa/login`, `/en/login?mode=register`, `/fa/opportunities`, `/fa/conferences` |
| `npm run test:browser` | BLOCKED — Chrome not installed |

## 7. Compliance Notes

- Homepage visual design was not changed.
- `ui-ux-pro-max` skill is available in this session; no visual redesign was done in R01.
- No build errors were hidden (`ignoreBuildErrors` not used, ESLint not disabled).
