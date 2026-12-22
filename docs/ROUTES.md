# PajouhNama — Routes

## Implemented

| Route | Type | Data source | Notes |
|---|---|---|---|
| `/[lang]` | Dynamic | `GET /opportunities/`, `/needs/`, `/countries/`, `/disciplines/`, `/organizations/` | Redesigned homepage: hero, gated 3D globe, stats, selected opportunities, needs, conferences teaser |
| `/[lang]/opportunities` | Dynamic | `GET /api/v1/opportunities/` + `/countries/` + `/disciplines/` | Search + status/country/discipline/ordering filters + pagination + URL state |
| `/[lang]/opportunities/[id]/[slug]` | Dynamic | `GET /api/v1/opportunities/{id}/` | Detail; 404 on missing |
| `/[lang]/needs` | Dynamic | `GET /api/v1/needs/` | Search + error/empty states |
| `/[lang]/atlas` | Dynamic | `GET /api/v1/countries/` | Country list + link to 3D globe |
| `/[lang]/login` | Dynamic | `POST /api/v1/auth/login/` | Password login; refresh token in sessionStorage, access token in memory |
| `/[lang]/conferences` | Dynamic | `GET /api/v1/conferences/` | List + filters (scope, accepting papers) |
| `/[lang]/conferences/calendar` | Dynamic | — | Conferences calendar view |
| `/[lang]/atlas/countries` | Dynamic | `GET /api/v1/countries/` | Country list with opportunity counts |
| `/[lang]/atlas/organizations` | Dynamic | `GET /api/v1/organizations/` | Organizations & sponsors list |
| `/[lang]/atlas/disciplines` | Dynamic | `GET /api/v1/disciplines/` | Scientific disciplines tree |
| `/[lang]/atlas/programs` | Dynamic | `GET /api/v1/programs/` | Support programs list |
| `/[lang]/opportunities/advanced` | Dynamic | — | Advanced search form |
| `/[lang]/workspace` | Dynamic | — | My workspace overview |
| `/[lang]/workspace/saved` | Dynamic | — | Saved opportunities |
| `/[lang]/workspace/folders` | Dynamic | — | Personal folders |
| `/[lang]/workspace/compare` | Dynamic | — | Compare saved opportunities |
| `/[lang]/workspace/notes` | Dynamic | — | Notes and notes |
| `/[lang]/workspace/planner` | Dynamic | — | Planner and goals |
| `/[lang]/workspace/calendar` | Dynamic | — | Calendar view |
| `/[lang]/workspace/watchlist` | Dynamic | — | Watchlist of opportunities |
| `/[lang]/workspace/searches` | Dynamic | — | Saved searches |
| `/_not-found` | Static | — | Branded bilingual 404 |

## Language handling

- `src/proxy.ts` rewrites language-less URLs to `/fa/...`.
- `/[lang]/layout.tsx` validates `fa` and `en` and sets `lang`/`dir`.
- New pages render a language switcher that preserves the current route.
