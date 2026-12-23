# Feature Matrix — PajouhNama Platform

Status values: COMPLETE · PARTIAL · UI ONLY · API ONLY · BROKEN · MISSING · BLOCKED

| Feature / Module | Frontend | Backend API | Status | Notes |
|---|---|---|---|---|
| Bilingual Homepage (FA/EN) | Present | Opportunities/needs/countries/disciplines | PARTIAL | Uses local `catalog(today)` mock data; redesign scheduled R03 |
| Navigation (Header/Footer/Menu) | Present | — | PARTIAL | Some links point to routes that do not exist yet (`/submit`, public pages) |
| Opportunities list & filters | Present | `GET /opportunities/` + facets | COMPLETE | API-driven, URL state, pagination, error/empty states |
| Advanced search | Present | `GET /opportunities/` filters | COMPLETE | Type, collection, acceptance, country, discipline, dates, amount, ordering |
| Bilingual search `/[lang]/search` | Present (completed in R01) | `GET /search/` | COMPLETE | q, mode, title-only, pagination, opportunity + need hits |
| Opportunity detail | Present | `GET /opportunities/{id}/` | COMPLETE | 404 on missing |
| Needs list & detail | Present | `GET /needs/`, `GET /needs/{id}/` | COMPLETE | API-driven |
| 3D Atlas Globe | Present | `GET /countries/` etc. | PARTIAL | Three.js loads on homepage; atlas lists are API-driven; visual QA pending |
| Atlas pages (countries, orgs, disciplines, programs) | Present | Matching API endpoints | COMPLETE | API-driven lists |
| Authentication | Login + register + OTP + reset UI (R01) | `/auth/*` | COMPLETE (UI) / UNVERIFIED E2E | UI wired to client API; needs live backend to verify (R06) |
| Admin login | Present | `POST /auth/login/` + admin check | PARTIAL | Uses separate `admin-session` helper; basic |
| Admin panel (users, audit, sessions, profile) | Present | Accounts/admin endpoints | PARTIAL | Basic views only; redesign R10, content mgmt R11–R13 |
| Researcher Workspace (`/me/*`) | Static shells with sign-in gate | `workspace` app exists | UI ONLY | API client methods exist; wiring scheduled R07 |
| Conferences | Honest empty state list + detail page | `conferences` app | MISSING | No backend module; scheduled R08 |
| Eligibility check | Not built | `POST /eligibility/check/` | API ONLY | UI scheduled R05/R07 |
| Submissions / corrections / contact forms | Not built | `submissions` app | API ONLY | UI scheduled R09 |
| Editorial workflow / import / audit | Not built | `editorial/*` endpoints | API ONLY | UI scheduled R12 |
| Saving, compare, calendar, planner actions | Not built | `workspace` endpoints | API ONLY | Scheduled R07 |
| Public pages (about, help, FAQ, privacy, terms) | Not built | — | MISSING | Scheduled R09 |
| Dev quick-login endpoints | — | `config/quick_login_views.py` (not wired) | BROKEN | `config/urls.py` imports `.quick_login`; recorded for R06 |
| Browser E2E tests | `qa/browser.mjs` present | — | BLOCKED | Needs Chrome + running server + API |
