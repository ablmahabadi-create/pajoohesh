# PajouhNama — Frontend Coverage (updated in R09)

Every public page with its data source, API, rendering model, cache, error state, empty state and authentication requirement. "Server" means a React Server Component; "Client" means a Client Component using the same-origin `/api/v1/*` proxy. No public page shows mock data when the API fails.

| Route | Data source / API | Rendering | Cache | Error state | Empty state | Auth |
|---|---|---|---|---|---|---|
| `/[lang]` homepage | `GET /opportunities/?page_size=3` + `GET /conferences/?collection=upcoming&page_size=3` (`serverFetch` in `previews.tsx`) | Server sections + client chrome (`Header`, `Globe`, `Atlas`) | `revalidate: 60` (server fetch) | Honest inline state per section with discovery links; no mock records | "Nothing published yet" text per section | None |
| `/[lang]/opportunities` | `api.opportunities.list`, `api.opportunities.facets`, countries/disciplines/organizations via `/api/v1/*` (client `OpportunityExplorer`) | Server shell + Client | Client fetch; URL holds filter state | `StateNotice` / `RetryButton` | `EmptyState` with reset link | None |
| `/[lang]/opportunities/advanced` | Same API as list with full filter set | Server shell + Client | Client fetch; URL state | `StateNotice` / retry | `EmptyState` | None |
| `/[lang]/opportunities/[id]/[slug]` | `GET /opportunities/{id}/` + similar + countries | Server | `revalidate: 60` (detail), `120` (similar), `600` (countries) | `StateNotice` with retry link | Not applicable (detail) | None |
| `/[lang]/search` | `GET /search/`, `/search/facets/`, countries | Server + client filter widgets | `revalidate: 0` (search), `600` (countries) | `StateNotice` + `RetryButton` | `SearchX` notice with suggestions | None |
| `/[lang]/needs` | `GET /needs/` | Server | `revalidate: 60` | `StateNotice` + retry | Notice | None |
| `/[lang]/needs/[id]` | `GET /needs/{id}/` | Server | Default fetch cache | `notFound()` on 404; error notice | Not applicable | None |
| `/[lang]/conferences` | `GET /conferences/` (filters/facets) + `/countries/` + `/disciplines/` | Server | `revalidate: 0` (list), `600` (lookups) | `StateNotice` + retry | Empty collection state with reset | None |
| `/[lang]/conferences/[id]` | `GET /conferences/{id}/` + similar conferences | Server + client actions (`ConferenceActions`, `ReportConferenceError`) | `revalidate: 120` (similar); detail default | `notFound()` on 404; `StateNotice` on other errors | Not applicable | None to view; workspace actions require sign-in |
| `/[lang]/conferences/calendar` | `GET /conferences/calendar/?month=YYYY-MM` | Server | `revalidate: 0` | `StateNotice` | "No events this month" state | None |
| `/[lang]/atlas` | Counts from `/countries/`, `/disciplines/`, `/organizations/`, `/programs/`, `/conferences/?page_size=1` | Server + client globe (`World`) | `revalidate: 600` | Card shows `Unavailable` instead of a number | Not applicable | None |
| `/[lang]/atlas/countries` | `GET /countries/` | Server | `revalidate: 300` | `StateNotice` | Notice | None |
| `/[lang]/atlas/countries/[id]` | `GET /countries/{id}/` + `/conferences/?country=ISO` | Server | Conferences `revalidate: 120` | `notFound()` / error notice | Conference section omitted when none | None |
| `/[lang]/atlas/organizations` | `GET /organizations/` | Server | `revalidate: 300` | `StateNotice` | Notice | None |
| `/[lang]/atlas/organizations/[id]` | `GET /organizations/{id}/` + `/conferences/?organization=ID` | Server | Conferences `revalidate: 120` | `notFound()` / error notice | Conference section omitted when none | None |
| `/[lang]/atlas/disciplines` | `GET /disciplines/?page_size=500` | Server | `revalidate: 600` | `StateNotice` | Notice | None |
| `/[lang]/atlas/programs` | `GET /programs/` | Server | `revalidate: 300` | `StateNotice` | Notice | None |
| `/[lang]/sources` (R09) | `GET /sources/?search=&page=&page_size=18` (public-visibility rows only) | Server | `revalidate: 300` | `StateNotice` + `RetryButton` | Empty source state with "Suggest a source" link | None |
| `/[lang]/coverage` (R09) | Live counts from `/opportunities/`, `/needs/`, `/conferences/`, `/organizations/`, `/countries/`, `/disciplines/`, `/programs/`, `/sources/` (`?page_size=1` or full array) | Server | `revalidate: 300`; countries and disciplines `600` | Per-card `Unavailable` + warning `StateNotice` + retry | Not applicable (cards always render) | None |
| `/[lang]/about`, `/help`, `/methodology` (R09) | Static bilingual content in `src/lib/content.ts` (no API, no invented stats or contact details) | Server (static) | Static | Not applicable | Not applicable | None |
| `/[lang]/faq` (R09) | Static FAQ data in `src/lib/content.ts` rendered as native `<details>` | Server | Static | Not applicable | Not applicable | None |
| `/[lang]/privacy`, `/terms`, `/accessibility` (R09) | Static draft text in `src/lib/content.ts` with a visible "Draft — not legally reviewed" banner | Server | Static | Not applicable | Not applicable | None |
| `/[lang]/submit` (R09) | Static hub listing contribution forms | Server | Static | Not applicable | Not applicable | None |
| `/[lang]/submit/[kind]` (R09: `opportunity`, `need`, `conference`, `source`) | `POST /submissions/opportunity-suggestions/` (opportunity) or `POST /submissions/record-suggestions/` (need, conference, source); tracking `GET /submissions/{code}/` or `GET /submissions/record-suggestions/{code}/` | SSG shell (`generateStaticParams`) + Client form | No cache for POST; invalid kind calls `notFound()` | Inline field errors, `ApiError` message (offline/429/400), busy/disabled state, no duplicate submit after success | Not applicable | None (optional account attribution when signed in) |
| `/[lang]/corrections` (R09) | `POST /corrections/` (error report or correction request, optional `opportunity`/`conference` target via query params); tracking `GET /corrections/{code}/` | Server shell + Client form | No cache for POST | Inline field errors + server/offline message | Not applicable | None |
| `/[lang]/contact` (R09) | `POST /contact/` (support message) | Server shell + Client form | No cache for POST | Inline field errors + server/offline message | Not applicable | None |
| `/[lang]/login`, `/reset-password`, `/verify-email` | `/auth/login/`, `/auth/register/`, `/auth/otp/*`, `/auth/password-reset/*`, `/auth/verify-email/*` | Server shell + Client forms | Client state; access token kept in memory | Inline form error messages | Not applicable | None (reset/verify use tokens from links) |
| `/[lang]/workspace` and 14 sub-routes (`saved`, `folders`, `compare`, `notes`, `planner`, `calendar`, `watchlist`, `searches`, `notifications`, `alerts`, `history`, `profile`, `settings`, `security`) | `/api/v1/me/*` via `api.me` | Client (`WorkspaceShell`) | Client state + server persistence | Inline alerts with retry | `EmptyState` per section | Required (sign-in gate when signed out) |
| `/[lang]/admin/*` | Admin/accounts/audit endpoints | Client | Client state | Inline errors | Empty tables | Required (admin session; redesign R10) |
| `/[lang]/demo` | — | Server redirect to `/[lang]` | — | — | — | None |
| `/[lang]/[kind]` legacy | `legacyRedirects` in `src/app/routes.ts`; unknown kinds → `notFound()` | Server | — | Real HTTP 404 | — | None |

## Shared states and UX contracts

- **404**: `src/app/[lang]/not-found.tsx` (bilingual, branded) and `src/app/global-not-found.tsx`; unknown routes and missing records return a real HTTP 404 status (verified in R09 smoke).
- **Error boundary**: `src/app/[lang]/error.tsx` with a retry button.
- **Loading**: list/detail routes use skeletons (`DiscoverySkeleton`, `opportunity-explorer`) and busy/disabled buttons on forms. No route-level `loading.tsx` is used, because it streamed `notFound()` responses with HTTP 200 in R09 smoke; skeletons stay inside client lists while server 404s keep their correct status.
- **Empty states**: `EmptyState` and `StateNotice` are used on list pages; server pages without records show an honest note instead of mock rows.
- **Feedback**: forms use inline `role="alert"` errors and `role="status"` success panels with tracking codes; offline/network errors (`ApiError.status === 0`) show a clear "could not reach the server" message and keep the entered values for retry.
- **Confirmation**: multi-step forms end in a preview step before sending; workspace delete/destructive actions use existing confirm dialogs.
- **Language**: the header switcher keeps the current path, query string and hash; all R09 pages and forms exist in both `fa` and `en`.
- **Footer/navigation**: `PUBLIC_LINKS` (12 links) are rendered in both the main footer and the legacy `SiteShell` footer; each points to an existing route.

## Legacy file audit

| File | Status after R09 |
|---|---|
| `src/app/catalog.ts` | Kept: shared `tr()` translation helper, goal labels and globe flag codes. No mock records. |
| `src/app/state.tsx` | Kept: UI state (theme, globe dialog, language) used by homepage/atlas; no data mocking. |
| `src/app/routes.ts` | Kept: legacy path redirects; `guide` now redirects to `/help`. |
| `src/app/previews.tsx` | Kept: server component fetching real opportunities and conferences with honest error states. |
| `src/app/[lang]/demo/page.tsx` | Kept as a redirect to `/[lang]`; the mock showcase is retired. |
| `src/app/panel.tsx`, `src/app/discovery.tsx` (listed in the R09 brief) | Not present in the repository; discovery components live in `src/components/discovery/` and shared helpers in `src/lib/discovery.ts`. |
| `src/lib/discovery.ts` | Kept: shared labels, option builders, URL-safe helpers and status tones. |
| `src/lib/api.ts` | Browser client for `/api/v1/*`; R09 added `submissions.suggestRecord` and `submissions.recordSuggestionStatus`; no mock fallback. |
| `src/lib/server-api.ts` | Server fetch helper with `ServerResult`; returns `{ ok: false }` on API failure so pages show honest states. |
| `src/components/workspace-gate.tsx` | Kept for legacy shells; stale "local demo data" copy replaced with a sign-in instruction. |

## Verified in R09

- `npm run typecheck`, `npx eslint .` (0 errors, 6 pre-existing warnings) and `npm run build` pass.
- Built server against a temporary SQLite backend: `/fa` and `/en` pages for all 10 content pages, `/fa|/en/sources`, `/fa|/en/coverage`, `/fa|/en/contact`, `/fa|/en/corrections`, `/fa|/en/submit` and all four `/submit/[kind]` forms returned HTTP 200; `/fa/submit/bad`, unknown paths, `/fa/privacy-policy` and missing records returned real HTTP 404.
- Real data checks: only public sources appear on `/sources`; coverage counts match seeded records (0 opportunities, 1 need, 1 conference, 1 organization, 1 country, 1 discipline, 0 programs, 1 source); draft notice appears on legal pages.
- Real POST checks through the Next same-origin proxy: `/api/v1/contact/` → 201; `/api/v1/submissions/opportunity-suggestions/` → 201 + tracking id, public tracking GET → 200; `/api/v1/submissions/record-suggestions/` → 201 + tracking id, public tracking GET → 200; `/api/v1/corrections/` with `correction_request` → 201 + tracking id, public tracking GET → 200.
- Not verified: browser-driven interaction (multi-step clicks, preview, validation messages) and visual layout; no Chrome/Chromium in the VM and `CHROME_PATH` is unset. UI/UX Pro Max skill is not available; design follows `docs/DESIGN-SYSTEM.md` tokens.
