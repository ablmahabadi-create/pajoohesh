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

---

## 8. R02 CSS & Design System Audit

Date: 2026-12-23

### Files and real dependencies

| File | Imported by | Finding |
|---|---|---|
| `src/app/globals.css` | `[lang]/layout.tsx`, `global-not-found.tsx` | Base tokens + homepage + primitives; hardcoded focus/primary colors; 13 `!important`; minimal token set (no spacing/radius/motion/z-index) |
| `src/app/spatial.css` | `[lang]/layout.tsx` | Shared page shells + surfaces; different focus blue `#189ae8`; no `.atlas-source` |
| `src/app/daybreak.css` | `[lang]/layout.tsx` (before R02) | Replaced all tokens with warm `light-dark()` palette and overrode homepage rules; conflicted with `globals.css` and `spatial.css` |
| `src/app/mechanical.css` | `[lang]/layout.tsx` (before R02) | Loaded last → overrode every token with beige/brown (`--teal: #813821`); replaced approved navy/teal identity, left footer navy inconsistent; held `.atlas-source` used by homepage |
| `src/app/fig.css` | none | Dead stylesheet; its classes (`.figHero`, `.figSphere`, …) are only used by unreachable `src/app/Universe.tsx` |
| `src/app/[lang]/admin/admin.module.css` | admin pages, `AdminShell`, `LoginPageClient` | Module-scoped, had its own focus hex and hardcoded colors |

### Findings

1. **Theme conflict (critical):** last-imported theme file won; the live homepage rendered with mechanical brown brand on beige, contradicting the approved navy/teal identity and `spatial.css`.
2. **Dead CSS:** `fig.css` had no importer.
3. **Hardcoded colors:** focus blue in 3 places, primary button hex in `globals.css` and `spatial.css`, status marker hex in `admin.module.css`.
4. **Duplicate/high-specificity rules:** `.badge` defined twice, `.grid` reused for multiple layouts, `svg.lucide[width="24"]` forced `!important` in 8 places.
5. **Undefined tokens/classes:** `--navy-deep`, `--text-muted`, `--amber-soft`, `--amber-primary`, `.academic-grid-bg`, `.editorial-card`, `.btn` used in 8 pages with no CSS definition.
6. **Repeated inline styles:** 60+ inline style objects in workspace/detail pages (headings, stacks, buttons); nested `.wrap` inside `PageShell` main.
7. **Inconsistent spacing/radius:** new pages used 28/32px padding and 6–10px radius while the system uses 20–32px panels and 11/20/22px radii.

### Actions taken

- Removed `daybreak.css` and `mechanical.css` imports; deleted both files and `fig.css`; ported `.atlas-source` to `spatial.css`.
- Added full token set in `globals.css` (colors, typography, spacing, radius, elevation, border, focus, motion, z-index, container, breakpoints, data-viz) for light and dark.
- Unified focus ring on `--color-focus`; primary button tokens `#007065` / `#005c53` (5.99:1 / 7.91:1 white text).
- Removed `!important` by lowering `svg.lucide[width="24"]` with `:where(...)`.
- Replaced undefined classes/tokens and inline styles on 8 pages with `.panel`, `.panel-title`, `.panel-stack`, `.detail-layout`, `.kv`, `.check-row`, `.muted`, `.badge`.
- Added `StateNotice` component used by opportunities, search and needs pages.
- Verified: typecheck, lint, build all exit 0; 29 cloud-browser screenshots at 375–1920, fa/en, light/dark; no horizontal overflow; contrast and keyboard focus measured (see `docs/QA-REPORT.md`).
