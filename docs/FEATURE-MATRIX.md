# Feature Matrix — PajouhNama Platform

Status values: COMPLETE · PARTIAL · UI ONLY · API ONLY · BROKEN · MISSING · BLOCKED

| Feature / Module | Frontend | Backend API | Status | Notes |
|---|---|---|---|---|
| Bilingual Homepage (FA/EN) | Present | `GET /opportunities/` (server) + `GET /conferences/?collection=upcoming&page_size=3` (server) + `/[lang]/atlas-count` | COMPLETE (R03/R08) | Approved design kept; featured opportunities and up to 3 upcoming conferences from real API with honest states; no mock data |
| Navigation (Header/Footer/Menu) | Present | — | COMPLETE (R03) | Six-item menu from `menu.ts`; desktop dropdowns + mobile drawer/accordion; footer uses real groups only; dead links to `/submit` and public pages removed until R09 |
| Opportunities list & filters | Present | `GET /opportunities/` + facets | COMPLETE | API-driven, URL state, pagination, error/empty states |
| Advanced search | Present | `GET /opportunities/` filters | COMPLETE | Type, collection, acceptance, country, discipline, dates, amount, ordering |
| Bilingual search `/[lang]/search` | Present | `GET /search/` + `/search/facets/` + `/search/suggestions/` | COMPLETE (R04/R08) | q, mode, title-only, pagination; mixed opportunity, research need and conference hits; related concepts; `collection_type=conferences` supported |
| Opportunity detail | Present | `GET /opportunities/{id}/` | COMPLETE | 404 on missing |
| Needs list & detail | Present | `GET /needs/`, `GET /needs/{id}/` | COMPLETE | API-driven |
| Scientific conferences | Present: list, detail, calendar (R08) | `conferences` app: public list/detail/facets/calendar/ICS + editorial CRUD/workflow | COMPLETE (R08) | Independent paper/registration/event statuses; timezone-aware dates; extension history; indexing claim vs independent verification; published-only public; search/filters/ordering/pagination |
| Conference workspace actions | Present on detail page | `POST /me/saved-conferences/`, folder items, notes, tasks, reminders, calendar with `conference` | COMPLETE (R08) | Saved conferences list on workspace saved page; conference links in calendar/planner/folders/notes; public ICS per conference |
| 3D Atlas Globe | Present | `GET /countries/` etc. + `/[lang]/atlas-count` | PARTIAL | Three.js loads on homepage; dialog lists real countries and live counts with links to real pages; palette/fallback QA is R05 note |
| Atlas pages (countries, orgs, disciplines, programs) | Present | Matching API endpoints | COMPLETE (R05/R08) | API-driven lists; atlas, country and organization pages show conference cards/links; discipline rows link to conferences |
| Authentication | Login + register + OTP + reset UI | `/auth/*` | COMPLETE (UI) / UNVERIFIED E2E | UI wired to client API; needs Chrome + live backend to verify (R06) |
| Admin login | Present | `POST /auth/login/` + admin check | PARTIAL | Uses separate `admin-session` helper; basic |
| Admin panel (users, audit, sessions, profile) | Present | Accounts/admin endpoints | PARTIAL | Basic views only; redesign R10, content mgmt R11–R13 |
| Researcher Workspace (`/me/*`) | Present (R07) | `workspace` app | COMPLETE (R07/R08) | Void of localStorage mocks; typed contracts; saved, folders, notes, planner, calendar (+ICS), compare, watchlist, alerts, searches, notifications, history, profile/settings/security; saved conferences added R08 |
| Eligibility check | Present (R04 detail page) | `POST /eligibility/check/` | COMPLETE | — |
| Submissions / corrections / contact forms | Conference error report form (R08); general submission pages R09 | `submissions` app (+ `CorrectionRequest.conference`) | PARTIAL | Conference error report wired to `POST /corrections/`; full public forms R09 |
| Editorial workflow / import / audit | Conference API only; UI R12 | `/editorial/conferences/*`, `/editorial/conference-indexings/*`, `/editorial/opportunities/*`, `/editorial/import/*`, `/editorial/*` | API ONLY (R12) | Conference draft/review/publish/archive/revision/extend-deadline and indexing verification aligned with opportunity editorial workflow; tests cover it |
| Public pages (about, help, FAQ, privacy, terms) | Not built | — | MISSING | Scheduled R09 |
| Browser E2E tests | `qa/browser.mjs` present | — | BLOCKED | Needs Chrome + running server + API |
