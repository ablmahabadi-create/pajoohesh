# API Coverage — PajouhNama Platform

Source of truth: `pajouhnama-backend/config/api.py` (all groups mounted under `/api/v1/`) and `*/api_urls.py`.
Status values: COMPLETE · PARTIAL · UI ONLY · API ONLY · BROKEN · MISSING · BLOCKED

| Endpoint Group | Path(s) | Backend App | Frontend Usage | Status |
|---|---|---|---|---|
| Opportunities | `/opportunities/`, `/opportunities/{id}/`, `/opportunities-facets/` | `opportunities` | List, advanced, detail, homepage previews, R04 filters/facets | COMPLETE |
| Search | `/search/`, `/search/suggestions/`, `/search/facets/` | `search` + `opportunities` | `/[lang]/search` (R04) | COMPLETE |
| Research needs | `/needs/`, `/needs/{id}/` | `research_needs` | Needs list/detail, search hits | COMPLETE |
| Countries / geography | `/countries/`, `/countries/{id}/` | `geography` | Opportunities filters, atlas | COMPLETE |
| Disciplines | `/disciplines/` | `disciplines` | Opportunities filters, atlas | COMPLETE |
| Organizations | `/organizations/`, `/organizations/{id}/` | `organizations` | Atlas organizations | COMPLETE |
| Programs | `/programs/`, `/programs/{id}/` | `programs` | Atlas programs | COMPLETE |
| Sources | `/sources/` | `sources` | Not used yet | API ONLY |
| Auth | `/auth/register/`, `/auth/login/`, `/auth/refresh/`, `/auth/logout/`, `/auth/logout-all/`, `/auth/me/`, `/auth/otp/request/`, `/auth/otp/verify/`, `/auth/password-reset/`, `/auth/password-reset/confirm/`, `/auth/verify-email/`, `/auth/change-password/`, `/auth/sessions/`, `/auth/delete-account/` | `accounts` | Login/register/OTP/reset (R01), admin login, session restore | PARTIAL (UI complete, E2E needs backend; verify/delete-account unused) |
| Workspace (`/me/*`) | saved-opportunities, saved-conferences (R08), folders, folder-items (opportunity or conference), notes, tasks, reminders, saved-searches, alert-rules, watchlists, comparisons, recommendation-feedback, notifications, history, calendar, profile, preferences, export, import, data-deletion | `workspace` | R07: dashboard, saved, folders, notes, planner (tasks+reminders), calendar (+ ICS export), compare, watchlist, alerts, saved searches, notifications (read/read-all), history (clear) all use real APIs with typed contracts (`src/lib/workspace-types.ts`); profile/preferences in R06/R07; export (JSON/CSV ZIP/ICS), import (preview/apply, saved conferences, conference links, folder items) and data-deletion request UI added in R15 (`DataPrivacyClient`) | COMPLETE (R15; recommendation-feedback API only, no UI surface yet; import is limited to notes, tasks, saved searches, folders, folder items, reminders, calendar events, saved conferences) |
| Eligibility | `/eligibility/check/` | `opportunities` | R04 detail page `EligibilityChecker` | COMPLETE |
| Submissions & corrections | `/submissions/opportunity-suggestions/`, `/submissions/{tracking_id}/`, `/submissions/record-suggestions/` (+ tracking `/{tracking_id}/`), `/corrections/`, `/corrections/{tracking_id}/`, `/contact/`, editorial `/editorial/submissions/`, `/editorial/corrections/`, `/editorial/record-suggestions/` (+ approve/reject) | `submissions` | R09 forms: opportunity suggestion (`/submit/opportunity`), research need / conference / source suggestions (`/submit/need|conference|source`), error report + correction request (`/corrections`), contact (`/contact`); tracking lookup on forms; conference error report (R08); editorial UIs R12 | COMPLETE (R09) |
| Editorial | `/editorial/opportunities/*`, `/editorial/conferences/*`, `/editorial/conference-indexings/*`, `/editorial/import/*`, `/editorial/submissions/`, `/editorial/corrections/`, `/editorial/audit-logs/`, `/admin/users/` | `opportunities` / `conferences` / `audit` / `accounts` | Conference editorial API covered by tests; editorial UI R12 | API ONLY |
| Audit | `/audit/` group | `audit` | Admin audit page (basic) | PARTIAL |
| Conferences | `/conferences/`, `/conferences/{id}/`, `/conferences/facets/`, `/conferences/calendar/`, `/conferences/{id}/ics/`, `/editorial/conferences/` (+ review/publish/archive/extend-deadline/revisions), `/editorial/conference-indexings/` (+ verify) | `conferences` | R08 list, detail, calendar; homepage previews; search hits; atlas/country/organization links; workspace actions | COMPLETE (R08) |
| Dev quick login | `config/quick_login_views.py` | `config` | None | BROKEN (URL import mismatch; R06) |

Notes:
- Backend was not executed in R01. Django URL import mismatch (`urls.py` imports `.quick_login`, file is `quick_login_views.py`) must be checked in R06.
- Some routers define extra nested paths not listed above (e.g. editorial revisions, workspace resources); they are covered at group level.

## Backend gaps documented in R04

- `opportunities/api_urls.py` references undefined views (`SearchView`, `SearchSuggestionsView`, `SearchFacetsView`, `AdvancedOpportunityListView`, `OpportunityDetailView`); the backend cannot boot as-is. R04 ran against a temporary patched copy only. The repo backend was not changed.
- Facet values and filter IDs do not match: `/opportunities/` facets return discipline/organization names, while filters need numeric IDs. R04 maps names to IDs through `/disciplines/` and `/organizations/` lookups.
- Discipline and goal filters are not wired in the backend filter set; R04 sends the supported query params only.
- Opportunity detail has no organization logo field; R04 shows the organization name only.
- `last_checked` is derived from `evidence_items`; R04 shows it only when present.
- `/search/` exposes no inline facets; R04 calls `/search/facets/` in parallel.
- The temporary test backend used SQLite and `seed_demo --no-users`; production database and users were not touched.
