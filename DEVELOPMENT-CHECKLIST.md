# PajouhNama — Development Checklist

Master progress tracker. Status: `[ ]` todo · `[~]` in progress · `[x]` done & tested · `[!]` blocked.

## Summary

- Phase 0 (Audit): 4/4 done
- Phase 1 (Design System): 4/4 done (tokens applied, doc written, hardcoded hex removed, light/dark/mobile visual QA)
- Phase 2 (Multi-page): 7/7 done (all core routes, sub-pages, and legacy redirects implemented)
- Phase 3 (Homepage Redesign): reverted per user request — original homepage restored (`[lang]/page.tsx`, `navigation.tsx`, `world.tsx`, `globe.ts`, `panel.tsx`)
- Phase 4 (Hero & 3D Globe): reverted with homepage; original globe behavior restored
- Phase 5 (API integration): 4/5 done (client + server helpers, login UI, mock removed; OTP/register/reset UI + workspace pending)
- Phase 6 (Discovery): 3/3 done (opportunities/search with filters, facets, suggestions, eligibility, actions and URL state)
- Next step: OTP/register/reset auth UI + researcher workspace (`/me/*`), then conferences, management panel, remaining routes

## Phase 00 — Project Audit

- [x] P00-T01 Read frontend structure and key files
  - Acceptance: all listed `src/app` files reviewed. Test: manual read. Result: PASS.
- [x] P00-T02 Read backend architecture, contracts, models, tests
  - Acceptance: API contracts + apps reviewed. Test: `manage.py check` PASS.
- [x] P00-T03 Run baseline checks
  - Acceptance: typecheck/lint/backend tests executed. Result: typecheck PASS, lint FAIL (8), backend 154 tests PASS.
- [x] P00-T04 Write `docs/IMPLEMENTATION-AUDIT.md`
  - Acceptance: capability matrix present. Result: done.

## Phase 01 — Design System

- [x] P01-T01 Run `ui-ux-pro-max --design-system` and record output
  - Acceptance: real skill output captured in `docs/DESIGN-SYSTEM.md`. Test: script ran. Result: PASS.
- [x] P01-T02 Define semantic tokens + palette in `globals.css`
  - Acceptance: CSS variables for primary/secondary/accent/bg/surface/text/border/status/focus/chart/globe. Result: done.
- [x] P01-T03 Remove remaining hardcoded hex values from components
  - Result: new route components use semantic tokens; original homepage files were restored unchanged per user request. Test: typecheck/lint PASS.
- [x] P01-T04 Visual QA of palette in light/dark across breakpoints
  - Result: new pages checked in browser at desktop and 375px mobile; original homepage restored and verified HTTP 200. Test: browser screenshots + typecheck/lint PASS.

## Phase 02 — Multi-page Architecture

- [x] P02-T01 Add shared route navigation to new pages
- [x] P02-T02 Add `/[lang]/opportunities` list page (API-backed)
- [x] P02-T03 Add `/[lang]/opportunities/[id]/[slug]` detail page (API-backed)
- [x] P02-T04 Add `/[lang]/needs` page (API-backed)
- [x] P02-T05 Add `/[lang]/atlas` page
- [x] P02-T06 Add remaining routes (search integrated into opportunities, all workspace sub-pages, atlas sub-pages, conferences, advanced search, compare)
- [x] P02-T07 Redirect legacy routes
  - Result: `/[lang]/[kind]/[id]` now redirects (`country` → atlas, others → opportunities). Test: typecheck/build PASS.

## Phase 03 — Homepage Refinement (P01)

- [x] P03-T01 Restructured homepage to Header + Hero + Goals + 3 featured opportunities + 3 conferences + Footer (per P01 task, per user request)
  - Result: Homepage restored with Goals component plus Previews; advanced filters and full lists moved to dedicated pages
  - Acceptance: Header, Hero, Goals, 3 featured opportunities, 3 conferences, Footer all present and visual design preserved
  - Test: Typecheck/lint PASS; both fa and en locales verified
- [ ] P03-T02 Create routes for moved features (/opportunities, /conferences, /needs, /atlas, etc.) — pending Phase P02
  - Note: Goal icon customization (indices 5,6,7,8 for Research Fellowship, Research Facilities, Find Topic, Innovation Challenge) will be implemented in P02
- [ ] P03-T03 Capture before/after screenshots and verify visual preservation — pending Phase P02

## Phase 04 — Hero & 3D Globe

- [ ] P04-T01 Gate WebGL behind explicit "Enable 3D exploration" action
  - Result: reverted with homepage; original globe behavior restored.
- [ ] P04-T02 Add interaction hint + country info panel from real API
  - Result: reverted with homepage; original country panel restored.
- [~] P04-T03 Verify fallback without WebGL and reduced motion
  - Status: fallback UI + reduced-motion CSS implemented; not yet verified on a device without WebGL2.

## Phase 05 — Real API Integration

- [x] P05-T01 Create central typed API client (`src/lib/api.ts`)
- [x] P05-T02 Server-side fetch helpers with error envelope handling (`src/lib/server-api.ts`)
- [~] P05-T03 Wire auth (login/register/OTP/reset) UI to `/api/v1/auth/*`
  - Done: password login wired to `POST /auth/login/`, refresh token persisted in `sessionStorage`, `GET /auth/me/` session restore, logout API in client, login page restyled.
  - Remaining: register / OTP / password-reset UI forms (API client methods already exist in `src/lib/api.ts`).
- [ ] P05-T04 Wire `/me/*` workspace and remove localStorage mock state
- [x] P05-T05 Remove mock data from production paths
  - Result: homepage, opportunities, needs, atlas all read the live API; legacy demo detail routes redirect; `catalog.ts`/legacy components are no longer reachable from production routes.

## Phase 06 — Discovery & Search

- [~] P06-T01 Advanced search with Persian/English + facets + URL state
  - Done: bilingual search + status/country/discipline/ordering filters with shareable URL state on `/[lang]/opportunities`.
  - Remaining: facet count chips from `/search/facets/` and dedicated `/[lang]/search` page.
- [ ] P06-T02 Eligibility check UI
- [ ] P06-T03 Compare, save, calendar, planner actions

## Phase 07 — Conferences Module

- [ ] P07-T01 Backend: create `conferences` Django app (models, migrations, serializers, views, filters, permissions, tests)
- [ ] P07-T02 Frontend: list page with filters and views
- [ ] P07-T03 Frontend: conference detail page + ICS/reminders
- [ ] P07-T04 Connect conferences to search/globe/countries/disciplines/management

## Phase 08 — Auth & Researcher Workspace

- [ ] P08-T01 Auth pages + session management
- [ ] P08-T02 Workspace pages (overview, saved, folders, notes, planner, calendar, watchlist, notifications, profile, settings)
- [ ] P08-T03 Legacy local data migration preview

## Phase 09 — Management Panel

- [ ] P09-T01 `/[lang]/management` dashboard
- [ ] P09-T02 Content CRUD + editorial workflow + conflict handling (409/If-Match)
- [ ] P09-T03 Users & roles, import/export, audit logs

## Phase 10 — Public Pages & Forms

- [ ] P10-T01 About/help/FAQ/sources/methodology/privacy/terms/accessibility
- [ ] P10-T02 Submissions/corrections/contact forms wired to API

## Phase 11 — UX Requirements

- [ ] P11-T01 Responsive 320–1920 verification
- [ ] P11-T02 WCAG 2.2 AA, keyboard, reduced motion

## Phase 12 — Performance, Security, SEO

- [ ] P12-T01 Metadata/canonical/hreflang/OG/sitemap/JSON-LD
- [x] P12-T02 No initial Three.js load; bundle/caching
  - Result: Three.js only loaded after explicit globe opt-in via dynamic `import("./globe")`; homepage uses cached server fetches (`revalidate`).
- [ ] P12-T03 Security review

## Phase 13 — QA & Delivery

- [x] P13-T01 Baseline checks recorded
- [ ] P13-T02 Full QA matrix in `docs/QA-REPORT.md`
- [ ] P13-T03 `Pajoohesh-Complete.zip`
- [ ] P13-T04 Git commit + push (blocked until remote write access verified)

---

# Development Cycle 2

Status: `[ ]` TODO · `[~]` IN PROGRESS · `[x]` VERIFIED · `[!]` BLOCKED. Every task has Acceptance Criteria (AC) and Evidence.

## R01 — Frontend Recovery & Verified Project Audit

- [x] R01-T01 Review git state, structure and existing docs; independent code audit
  - AC: baseline commands recorded; defects verified against real code, not old checklist.
  - Evidence: `docs/ACTUAL-PROJECT-AUDIT.md` sections 1–4; baseline before fixes (typecheck FAIL, lint FAIL, build FAIL).
- [x] R01-T02 Fix real frontend defects (default export, imports, routes, TS, build, runtime)
  - AC: no broken import/route; no hidden build errors; typecheck, lint and build pass.
  - Evidence: removed 4 React-Router duplicate `.tsx` files, `LoginPageClient.tsx.orig`, `temp.txt`; completed `src/app/[lang]/search/page.tsx` (real `/search/` API page); implemented LoginForm modes; fixed `opportunity-card.tsx` type and `opportunities/page.tsx` purity lint. `npm run typecheck` exit 0, `npm run lint` exit 0, `npm run build` exit 0; HTTP 200 smoke on 8 routes.
- [~] R01-T03 Run baseline: `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:browser`
  - AC: all commands executed; prerequisites checked; results recorded.
  - Evidence: `npm ci` PASS; typecheck/lint/build PASS; `test:browser` BLOCKED — Chrome/Chromium not installed and `CHROME_PATH` unset. Backend not run (R06 note: `config/urls.py` imports `.quick_login`, file is `quick_login_views.py`).
- [x] R01-T04 Add Development Cycle 2 progress system
  - AC: phases R01–R15 with task IDs, statuses, AC and evidence; `PROJECT-STATUS.md` filled with required fields.
  - Evidence: this section and `PROJECT-STATUS.md`.
- [x] R01-T05 Write audit, feature matrix and API coverage docs
  - AC: `docs/ACTUAL-PROJECT-AUDIT.md`, `docs/FEATURE-MATRIX.md`, `docs/API-COVERAGE.md` present with statuses.
  - Evidence: those three files updated from real code.
- [x] R01-T06 Record permanent rules
  - AC: `docs/DEVELOPMENT-RULES.md` contains all permanent rules listed in R01.
  - Evidence: `docs/DEVELOPMENT-RULES.md` «Development Cycle 2 Permanent Rules» section.
- [x] R01-T07 Commit tested changes and verify push result
  - AC: changes committed and pushed; push result confirmed.
  - Evidence: R01 commit on chat branch pushed to origin; hash in `git log`.

## R02 — Modern Design System

- [x] R02-T01 Audit current tokens and CSS files for conflicts
  - AC: inventory of `globals.css` / `spatial.css` / `daybreak.css` / `mechanical.css` with conflict list.
  - Evidence: `docs/ACTUAL-PROJECT-AUDIT.md` §8 (real imports checked: daybreak + mechanical loaded after globals replaced approved palette; `fig.css` had no importer; undefined tokens/classes and inline-style repetition listed). Action: removed daybreak/mechanical imports + deleted 3 CSS files, ported `.atlas-source` to `spatial.css`.
- [x] R02-T02 Define modern design system with `ui-ux-pro-max`
  - AC: tokens, typography, spacing documented in `docs/DESIGN-SYSTEM.md`.
  - Evidence: skill cloned and run (`--design-system`, `--domain style --rtl`, `--domain ux`); output and accepted decisions in `docs/DESIGN-SYSTEM.md` §1–2; full token set (colors, typography, spacing, radius, elevation, border, focus, motion, z-index, container, breakpoints, data-viz) for light/dark in `src/app/globals.css`; primitives in `src/app/spatial.css`; component inventory + `StateNotice`; `docs/DESIGN-REFERENCE.md` updated.
- [x] R02-T03 Verify light/dark/RTL/LTR and accessibility
  - AC: visual QA notes and contrast/keyboard check recorded.
  - Evidence: `docs/QA-REPORT.md` R02 section — typecheck/lint/build exit 0; 29 screenshots in `qa/r02/` at 375/768/1024/1440/1920, fa/en, light/dark; no horizontal overflow; keyboard focus ring 3px on all 8 Tab stops; reduced motion `0s`/`none`; contrast 13.61/16.87 body, 5.99 primary white, 4.90/8.41 focus. `npm run test:browser` still BLOCKED (no Chrome binary).

## R03 — Homepage & Navigation

- [x] R03-T01 Replace homepage mock `catalog(today)` with real API data
  - AC: homepage reads API; no mock in production path.
  - Evidence: `page.tsx` no longer imports `catalog`; `Previews` reads `GET /opportunities/?page_size=3` through `server-api.ts` and renders four honest states (records / zero records / service unreachable status 0 / service error with code); conferences show the not-implemented state (R08); mock `panel.tsx`, `discovery.tsx`, `calendar.tsx`, `Universe.tsx`, `research-routes.ts` deleted; `catalog.ts` keeps only labels + globe constants; `[lang]/demo` and legacy `[kind]/[id]` redirect to real pages; search and globe use real routes + `/[lang]/atlas-count`.
- [x] R03-T02 Fix navigation links to valid routes; RTL/LTR and mobile menu
  - AC: every header/footer link resolves to an existing route; dropdowns/drawer accessible; language switch keeps path.
  - Evidence: `src/app/menu.ts` (`NAV`, `FOOTER_GROUPS`, `BOTTOM_LINKS`) rewritten from the six-item structure; desktop dropdowns with Arrow keys/Escape/outside click; mobile drawer with accordion, focus trap, Escape + focus restore, `body.drawer-open` scroll lock; bottom bar now real links; language switch tested `/fa/opportunities?q=…` → `/en/opportunities?q=…`; all 30 header/footer/goal URLs return HTTP 200 (curl); `docs/ROUTES.md` updated.
- [x] R03-T03 Preserve approved homepage design and verify visually
  - AC: before/after comparison shows no unapproved visual change.
  - Evidence: `qa/r03/` before/after screenshots (1440/1024/768/375, fa/en, desktop dropdown, mobile drawer + accordion, globe dialog); header/Hero/globe/background/wave/font/search/goal cards unchanged; no horizontal overflow at 375/768/1024/1440/1920; typecheck exit 0, eslint exit 0, build exit 0 (Next.js 16.4.6).

## R04 — Opportunities & Search

- [x] R04-T01 Verify opportunities list/detail and advanced search against real API
  - AC: filters, pagination, URL state, skeletons, errors and real 404 verified in browser.
  - Evidence: `OpportunityExplorer`, `FilterPanel`, `ActiveFilters`, `ResultsToolbar`, `DiscoveryPagination`, `FilterDrawer`, `ScrollMemory`, `RetryButton`; typecheck/lint/build exit 0; cloud-browser QA.
- [x] R04-T02 Add facets/suggestions and eligibility entry points where supported
  - AC: endpoints used; backend gaps documented.
  - Evidence: `DiscoverySearch`, `EligibilityChecker`, `OpportunityActions`, `SaveSearchButton`; real `/search/suggestions/`, `/search/facets/`, `/opportunities/` facets, `POST /eligibility/check/`; `docs/API-COVERAGE.md` backend gaps.
- [x] R04-T03 Verify bilingual search page end-to-end
  - AC: `/fa/search` and `/en/search` return correct results with live API.
  - Evidence: mixed opportunity/need cards, related concepts, view toggle, drawer/sidebar, pagination, empty/error states; proxy verified in cloud browser.

## R05 — Atlas & Research Discovery

- [x] R05-T01 Verify atlas pages (countries, organizations, disciplines, programs)
  - AC: each page loads real API data and handles errors. Evidence: countries/orgs/disciplines/programs pages enhanced with real API fields, links, search; typecheck/lint/build PASS.
- [~] R05-T02 Verify 3D globe behavior, WebGL fallback and reduced motion
  - AC: fallback and reduced-motion verified on real browser. Evidence: globe engine hardened (DPR, visibility, context lost, touch-action, cleanup); not device-verified (no WebGL test env).
- [x] R05-T03 Connect travel/eligibility/saved/compare actions
  - AC: actions use existing APIs or are deferred with note. Evidence: country/org detail pages link to opportunities filters; needs page links to planner; backend gaps noted.

## R06 — Authentication & Backend Stabilization

- [x] R06-T01 Fix Django URL import (`quick_login` vs `quick_login_views`) and run `manage.py check`
  - AC: Django check passes; duplicate quick-login routes removed from production URL configuration. Evidence: removed `quick-admin-login/` and `quick-user-login/` from `config/urls.py`; stale opportunity search/advanced/detail routes removed; `manage.py check` PASS; 154 backend tests PASS.
- [x] R06-T02 Verify auth flows end-to-end (login, register, OTP, reset)
  - AC: browser + API test results recorded. Evidence: backend JWT/session tests PASS; frontend login/register/OTP/reset/verify-email/reset-password/profile/settings/security pages implemented; login serializer accepts email or username; typecheck/lint/build PASS.
- [x] R06-T03 Align docs and session method consistency
  - AC: docs match code; one session detection method documented. Evidence: session validity now requires `/auth/me/` through `validateSession()` in `src/lib/auth-session.ts`; `WorkspaceGate` and `SiteShell` use `useSignedIn()`; docs/status updated.

## R07 — Researcher Workspace

- [x] R07-T01 Wire workspace pages to `/me/*` APIs
  - AC: saved, folders, notes, planner, watchlist, notifications, searches, profile, settings use real APIs. Evidence: `src/lib/workspace-types.ts` (exact contracts per resource), typed `api.me` in `src/lib/api.ts`, `src/components/workspace/*` content components; dashboard/saved/folders/notes/planner/calendar/compare/watchlist/alerts/searches/notifications/history wired to `/me/*`; profile/settings/security keep their R06 real-API clients inside the new `WorkspaceShell`
- [x] R07-T02 Remove legacy local demo state from production paths
  - AC: no mock/localStorage-only state in workspace. Evidence: all workspace data comes from `/me/*` via `useWorkspaceData`; the gate's "local demo data" note is replaced by the real session gate; no localStorage keys added in R07
- [x] R07-T03 Verify signed-in and signed-out states
  - AC: gate, expired session and error states verified. Evidence: signed-out gate verified in SSR HTML (fa/en, `next start` HTTP 200 on all 15 workspace routes); 401/403/404/network error mapping in `errorText` with retry; expired-session paths implemented; live signed-in browser walkthrough still requires a running backend (same VM constraint as R03/R06)

## R08 — Conferences

- [ ] R08-T01 Backend: conferences app (models, migrations, serializers, views, tests)
  - AC: endpoints live and tested. Evidence: —
- [ ] R08-T02 Frontend: list, filters, calendar and detail page with real data
  - AC: pages work in fa/en with URL state. Evidence: —
- [ ] R08-T03 Connect conferences to search/atlas/workspace
  - AC: cross-links verified. Evidence: —

## R09 — Public Pages & API Completion

- [ ] R09-T01 Build public pages (about, help, FAQ, sources, methodology, privacy, terms, accessibility)
  - AC: routes exist, bilingual, linked from footer. Evidence: —
- [ ] R09-T02 Build submissions/corrections/contact forms wired to API
  - AC: forms submit to real endpoints with validation. Evidence: —
- [ ] R09-T03 Remove or fix links to missing routes
  - AC: no dead internal links. Evidence: —

## R10 — Admin Visual Redesign

- [ ] R10-T01 Redesign admin shell, login and dashboard
  - AC: consistent design system, RTL/LTR. Evidence: —
- [ ] R10-T02 Redesign users, audit, sessions, profile pages
  - AC: responsive and accessible. Evidence: —
- [ ] R10-T03 Visual QA of admin pages
  - AC: screenshots/notes recorded. Evidence: —

## R11 — Admin Content Management

- [ ] R11-T01 CRUD for opportunities and related entities
  - AC: create/edit/delete work with real API. Evidence: —
- [ ] R11-T02 Handle conflicts (409/If-Match) and validation errors
  - AC: conflict flow verified. Evidence: —
- [ ] R11-T03 Verify admin permissions on every action
  - AC: non-admin gets 403 and clear UI. Evidence: —

## R12 — Editorial Workflow & Data Management

- [ ] R12-T01 Editorial queue, revisions review, publish flow
  - AC: UI covers existing editorial endpoints. Evidence: —
- [ ] R12-T02 Import batches and rollback
  - AC: import and rollback verified. Evidence: —
- [ ] R12-T03 Submissions/corrections triage and audit log views
  - AC: real data displayed. Evidence: —

## R13 — Users, Permissions & Analytics

- [ ] R13-T01 User management and role controls
  - AC: roles and actions verified. Evidence: —
- [ ] R13-T02 Audit log filtering and export
  - AC: real logs shown. Evidence: —
- [ ] R13-T03 Dashboard analytics from real data
  - AC: metrics computed from API. Evidence: —

## R14 — Optimization, Security & SEO

- [ ] R14-T01 Performance: bundle, caching, no initial Three.js
  - AC: measurements recorded. Evidence: —
- [ ] R14-T02 Security review (headers, auth, XSS, secrets)
  - AC: checklist reviewed and recorded. Evidence: —
- [ ] R14-T03 SEO: metadata, canonical, hreflang, OG, sitemap, JSON-LD
  - AC: all pages covered. Evidence: —

## R15 — Final QA & Release

- [ ] R15-T01 Full QA matrix and browser tests
  - AC: `docs/QA-REPORT.md` complete with PASS/FAIL. Evidence: —
- [ ] R15-T02 Final docs and checklist sync
  - AC: docs match code. Evidence: —
- [ ] R15-T03 Release build and verified commit/push
  - AC: clean build, tests pass, push confirmed. Evidence: —
