# PajouhNama — QA Report

Date: 2026-12-23 (Development Cycle 2, R01)

All results below were executed in this session. Statuses: PASS / FAIL / BLOCKED / NOT RUN.

## Automated checks — before R01 fixes

| Check | Command | Result |
|---|---|---|
| Dependency install | `npm ci` | PASS |
| Frontend TypeScript | `npm run typecheck` | FAIL (27 errors in `src/app/[lang]/opportunities/[id]/[slug].tsx`) |
| Frontend ESLint | `npm run lint` | FAIL (21 errors, 5 warnings) |
| Frontend production build | `npm run build` | FAIL («Failed to type check») |
| Browser test | `npm run test:browser` | NOT RUN (build failed) |

## Automated checks — after R01 fixes

| Check | Command | Result |
|---|---|---|
| Dependency install | `npm ci` | PASS |
| Frontend TypeScript | `npm run typecheck` | PASS |
| Frontend ESLint | `npm run lint` | PASS |
| Frontend production build | `npm run build` | PASS |
| HTTP smoke (`npm run start`) | curl on 8 routes | PASS — 200 on `/fa`, `/en`, `/fa/search`, `/en/search?q=test`, `/fa/login`, `/en/login?mode=register`, `/fa/opportunities`, `/fa/conferences` |
| Browser test | `npm run test:browser` | BLOCKED — Chrome/Chromium not installed, `CHROME_PATH` unset |
| Backend Django check | — | NOT RUN in R01 (recorded for R06; URL import issue found) |
| Backend test suite | — | NOT RUN in R01 |

## R01 fixed defects

- Removed 4 broken duplicate `.tsx` files using `react-router-dom` (build failure cause).
- Completed `/[lang]/search` page with Default Export and real `/search/` API.
- Implemented `mode` handling (login/register/otp/reset) in `LoginForm`.
- Fixed `organization_names` type usage in `OpportunityCard`.
- Removed `LoginPageClient.tsx.orig` and `temp.txt`.
- Fixed render-time `Date.now()` lint error using `deadlineWithin()`.

## Scenario matrix (R01 state)

| Scenario | Status | Notes |
|---|---|---|
| Homepage `/fa` and `/en` render | PASS | HTTP 200; still uses mock `catalog(today)` (R03) |
| Search page `/fa/search`, `/en/search?q=...` render | PASS | Real API call; API not running in test → honest error state |
| Login modes render | PASS | `/fa/login`, `/en/login?mode=register` return 200 |
| Login/register/OTP/reset against live API | NOT RUN | Requires backend (R06) |
| Opportunities list/filter end-to-end | BLOCKED | Needs running backend |
| Conferences list | BLOCKED | No backend module (R08) |
| Workspace actions | NOT RUN | UI shells only (R07) |
| Browser E2E (`qa/browser.mjs`) | BLOCKED | No Chrome binary |
| RTL/LTR + mobile layout | NOT RUN | Needs browser |
| Internal links check | PARTIAL | Known missing routes: `/submit`, `/about`, `/help`, `/faq`, `/privacy`, `/terms` (R09) |

## Known gaps

- Homepage still uses mock data.
- Workspace is UI-only.
- Conferences module missing.
- Admin panel basic.
- Backend URL import mismatch for quick login.
- Browser test prerequisites missing.

---

# R02 — Modern Design System (frontend only)

Date: 2026-12-23

## Automated checks after R02

| Check | Command | Result |
|---|---|---|
| Frontend TypeScript | `npm run typecheck` | PASS (exit 0) |
| Frontend ESLint | `npx eslint .` | PASS (exit 0) |
| Frontend production build | `npm run build` | PASS (exit 0, Next.js 16.4.6, 40 pages) |
| Static CSS served after restart | curl on hashed `/_next/static/chunks/*.css` | PASS — 200, contains `--teal-strong:#007065` |
| Browser E2E (`npm run test:browser`) | — | BLOCKED — no Chrome binary in VM; visual QA done with the cloud browser instead |

## CSS audit findings (before → action)

| Finding | Action |
|---|---|
| `daybreak.css` and `mechanical.css` loaded after `globals.css` replaced all tokens (mechanical last → brown `#813821` brand, beige background) | Removed imports from `[lang]/layout.tsx`; deleted both files; restored approved navy/teal identity |
| `fig.css` had no importer | Deleted after confirming no `@import` and no layout import |
| `mechanical.css` held the only `.atlas-source` rule (used by homepage search form) | Rule ported to `spatial.css` with `var(--teal)` |
| Undefined tokens `--navy-deep`, `--text-muted`, `--amber-soft`, `--amber-primary` in 8 pages | Replaced with `.panel`, `.panel-title`, `.panel-stack`, `.panel-link`/`.primary`, `.muted`, `.badge` |
| Undefined classes `academic-grid-bg`, `editorial-card` and 60+ repeated inline styles | Removed nested `.wrap`; converted to shared `.panel`, `.detail-layout`, `.kv`, `.check-row` classes |
| Hardcoded focus `#2189ff` (globals) vs `#189ae8` (spatial) vs `#2189ff` (admin module) | Unified on `--color-focus` token (`#0f6fd8` light / `#7cc4ff` dark) |
| `!important` used to fight `svg.lucide[width="24"]` specificity | Lowered global rule with `:where(...)`; removed 8 unnecessary `!important` (only reduced-motion + dialog cursor remain) |
| Filled button white text contrast with `#007e70` was borderline (computed 4.22 by the earlier probe; re-measured correctly: `#007065` gives 5.99:1) | Primary tokens set to `#007065` / hover `#005c53`; `.primary` gradient uses the tokens |
| Native checkboxes stretched to 44px and used browser blue | Added 18px checkbox/radio sizing with `accent-color: var(--teal)` |
| Repeated `.notice` markup on 3 list pages | Extracted `StateNotice` component and reused it |

## Visual QA (real screenshots in `qa/r02/`)

Cloud browser (Chromium) against `next start` on port 3000; 29 screenshots kept
(before + after). Viewports: 375, 768, 1024, 1440, 1920; languages fa/en; themes light/dark.

| Scenario | Result |
|---|---|
| Homepage `/fa` 1440 light/dark | PASS — navy hero, teal accents, approved globe/Hero/font preserved |
| Homepage `/en` 1440 light/dark, 375 light | PASS — LTR mirror, no overflow |
| Homepage 375 / 768 / 1024 / 1920 (fa) | PASS — `scrollWidth <= innerWidth` at all 5 widths |
| Opportunities `/fa/opportunities` light/dark, 375, `/en/opportunities` | PASS — navy page-head, filter bar, error notice (`API unavailable` — backend not running) |
| Search `/fa/search?q=test`, `/en/search?q=test` dark | PASS — page renders, honest API error state |
| Login `/fa/login`, `/en/login?mode=register` dark | PASS — auth card + navy head, mode links |
| Needs, Workspace, Workspace settings/profile, Conferences, Atlas, Admin login | PASS — shared panels/cards, no undefined tokens, checkbox 18px teal |
| Admin login | PASS — card renders; emoji eye toggle remains for R10 |
| Keyboard focus sequence (8 Tabs on `/fa`) | PASS — skip link → logo → nav; every stop outline `solid 3px rgb(15,111,216)` |
| Reduced motion emulation | PASS — `.goal` transition `0s`, animation `none` |
| Horizontal overflow in all checked pages | PASS — none |

## Measured contrast (WCAG 2.x, node calculation)

| Pair | Light | Dark |
|---|---|---|
| Body ink on background | 13.61:1 | 16.87:1 |
| Muted text on surface | 6.20:1 | 8.82:1 |
| Teal link on surface | 5.61:1 | 10.67:1 |
| White on primary button (hover) | 5.99:1 (7.91:1) | same token |
| Focus ring on surface | 4.90:1 | 8.41:1 |

## R02 gaps / not verified

- Backend was not running, so list/detail pages show the honest error/empty state; data rendering is verified in R04 with live API.
- Homepage still uses mock `catalog(today)` (R03).
- 375px homepage globe overlaps the "search published listings" link (pre-existing layout; R03).
- `npm run test:browser` still needs a Chrome binary (`CHROME_PATH`).


---

# R03 — Homepage Refinement & Premium Navigation (frontend only)

Date: 2026-12-23

## Automated checks after R03

| Check | Command | Result |
|---|---|---|
| Frontend TypeScript | `npm run typecheck` | PASS (exit 0) |
| Frontend ESLint | `npx eslint .` | PASS (exit 0) |
| Frontend production build | `npm run build` | PASS (exit 0, Next.js 16.4.6) |
| Header/footer/goal links | curl on every `menu.ts` href + goal hrefs with `/fa` prefix | PASS — 30 URLs, all HTTP 200 |
| Browser E2E (`npm run test:browser`) | — | BLOCKED — no Chrome binary in VM; QA done with the cloud browser |

Backend was not running (`http://localhost:8000` unreachable), so the homepage showed the honest “could not connect” state; the “records” and “zero records” branches were not exercised with a live API in this phase (R04 with live backend).

## Visual QA (`qa/r03/`)

| Scenario | Result |
|---|---|
| Homepage before vs after, 1440 fa/en | PASS — header/logo/hero/globe/background/wave/fonts/search/goal cards unchanged; only nav items, real states and footer groups changed |
| Homepage 375 / 768 / 1024 / 1440 / 1920 fa, 375/1440 en | PASS — no horizontal overflow (`scrollWidth <= clientWidth` at every width) |
| Mobile 375 hero | PASS — old overlapping “sample search” note removed; hero and bottom bar render correctly |
| Desktop dropdown (`.drop`) | PASS — opens under the trigger, 7 opportunity links / 7 workspace links, closes on outside click |
| Mobile drawer + accordion | PASS — start-side drawer in RTL, accordion expands 7 links, no leftover underlines, backdrop visible |
| Globe dialog from hero | PASS — opens modal, real region list + `/[lang]/atlas-count` lookup, links `/opportunities?country=IR` and `/atlas/countries`, Escape closes |

## Interaction checks (cloud browser)

| Test | Result |
|---|---|
| Dropdown keyboard | PASS — ArrowDown on trigger opens and focuses first link; ArrowDown moves to next link; Escape closes and returns focus to the trigger button |
| Drawer focus | PASS — focus moves to “بستن منو”; 10 consecutive Tab presses stay inside the drawer |
| Drawer close | PASS — Escape closes, `body` overflow returns to visible, focus returns to `.hamburger` |
| Scroll lock | PASS — `body` overflow `hidden` while the drawer is open |
| Search | PASS — typing «گرنت» + Enter navigates to `/fa/opportunities?q=گرنت` |
| Goal cards | PASS — links resolve to real filtered routes, e.g. `/en/opportunities?type=grants`; click navigates |
| Language switch | PASS — `/fa/opportunities?q=…` → `/en/opportunities?q=…` (path + query kept) |
| Opportunties page header | PASS — active section highlighted, header height 78px, layout intact |
| Login page | Info — login uses `SiteShell` (separate header), unchanged in R03 |

## R03 gaps / deferred

- Conferences: backend module missing → honest “not active yet” state on homepage and list; R08.
- Public pages/forms (`/submit`, `/about`, `/help`, `/faq`, `/privacy`, `/terms`, `/accessibility`): not built yet (R09); not linked from header/footer.
- Globe palette/lighting and WebGL fallback verification: R05 (globe files untouched in R03).
- `SiteShell` (login, needs list, opportunity detail) still has its own 4-link header; unifying it is part of the workspace/auth phases.
