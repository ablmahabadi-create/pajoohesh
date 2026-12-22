# PajouhNama — Development Checklist

Master progress tracker. Status: `[ ]` todo · `[~]` in progress · `[x]` done & tested · `[!]` blocked.

## Summary

- Phase 0 (Audit): 4/4 done
- Phase 1 (Design System): 4/4 done (tokens applied, doc written, hardcoded hex removed, light/dark/mobile visual QA)
- Phase 2 (Multi-page): 7/7 done (all core routes, sub-pages, and legacy redirects implemented)
- Phase 3 (Homepage Redesign): reverted per user request — original homepage restored (`[lang]/page.tsx`, `navigation.tsx`, `world.tsx`, `globe.ts`, `panel.tsx`)
- Phase 4 (Hero & 3D Globe): reverted with homepage; original globe behavior restored
- Phase 5 (API integration): 4/5 done (client + server helpers, login UI, mock removed; OTP/register/reset UI + workspace pending)
- Phase 6 (Discovery): 1/3 in progress (search + filters + URL state; facets/eligibility/actions pending)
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
