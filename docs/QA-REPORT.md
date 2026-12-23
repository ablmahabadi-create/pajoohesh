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
