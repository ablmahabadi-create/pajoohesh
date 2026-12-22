# PajouhNama — Implementation Audit (Phase 0)

Date: 2026-12-21

## Method

Audit performed against the working tree (not only the docs):

- Frontend: `src/app/[lang]/page.tsx`, `layout.tsx`, `globals.css`, `navigation.tsx`,
  `discovery.tsx`, `catalog.ts`, `panel.tsx`, `state.tsx`, `calendar.tsx`,
  `world.tsx`, `globe.ts`, `src/proxy.ts`.
- Backend: models, serializers, views, urls, permissions, migrations and tests
  in `pajouhnama-backend/`.
- Verification commands actually executed:
  - `npm run typecheck` → PASS
  - `npm run lint` → FAIL (8 errors in `src/app/global-not-found.tsx`)
  - `python manage.py check` (sqlite) → PASS
  - `python manage.py test` (sqlite) → PASS (154 tests)

## Capability matrix

| Capability | Status | Evidence |
|---|---|---|
| Bilingual FA/EN routing (`/[lang]`) | موجود و سالم | `src/app/[lang]/layout.tsx`, `src/proxy.ts` |
| Local fonts (Vazirmatn / Inter) | موجود و سالم | `public/fonts`, `globals.css` |
| Homepage hero + 3D globe | موجود ولی ناقص | `world.tsx` starts WebGL in `useEffect` without explicit user opt-in; spec requires opt-in |
| Globe country selection → results | موجود ولی ناقص | `world.tsx` filters demo catalog only, not real API |
| Demo catalog / mock data | موجود (Mock) | `catalog.ts` + `catalog()` — hardcoded records, must be replaced by API |
| LocalStorage personal state (`atlas-data`) | موجود (Mock) | `state.tsx`; backend `/me/*` exists but is not wired |
| Persian search / suggestions | موجود در بک‌اند و فاقد رابط کاربری | `/api/v1/search/`, `/search/suggestions/` |
| Opportunities list/detail API | موجود در بک‌اند و فاقد رابط کاربری | `/api/v1/opportunities/`, `/{id}/` |
| Research needs API | موجود در بک‌اند و فاقد رابط کاربری | `/api/v1/needs/` |
| Programs / organizations / countries / disciplines | موجود در بک‌اند و فاقد رابط کاربری | `programs`, `organizations`, `geography`, `disciplines` apps |
| Eligibility engine | موجود در بک‌اند و فاقد رابط کاربری | `/api/v1/eligibility/check/` |
| Auth (JWT, OTP, sessions, password reset) | موجود در بک‌اند و فاقد رابط کاربری | `accounts/` |
| Researcher workspace (`/me/*`) | موجود در بک‌اند و فاقد رابط کاربری | `workspace/` |
| Editorial workflow, revisions, conflicts | موجود در بک‌اند و فاقد رابط کاربری | `opportunities/editorial.py`, `management_views.py` |
| Import/Export + rollback | موجود در بک‌اند و فاقد رابط کاربری | `/editorial/import/`, `/me/import/` |
| Submissions / corrections / contact | موجود در بک‌اند و فاقد رابط کاربری | `submissions/` |
| Conferences module | نیازمند توسعه کامل | No Django app/model/endpoint exists |
| Multi-page architecture | نیازمند توسعه کامل | Frontend is one page + `[kind]/[id]` detail |
| Dedicated management panel | نیازمند توسعه کامل | Only Django Admin exists |
| Public pages (about/help/privacy/...) | نیازمند توسعه کامل | Not present |
| SEO (sitemap, hreflang, OG, JSON-LD) | موجود ولی ناقص | `generateMetadata` sets `robots: index:false` globally |
| Accessibility / reduced motion | موجود ولی ناقص | partial; needs audit |
| Central typed API client | نیازمند توسعه کامل | None exists |

## Known defects found

1. `src/app/global-not-found.tsx` uses raw `<a href="/fa/">` → 8 ESLint errors.
2. `world.tsx` initializes WebGL on mount instead of after explicit user action.
3. Homepage is overloaded (hero + goals + showcase + stats + directory + guide +
   methodology + calls) — violates the "vitrine" requirement.
4. All data is mock (`catalog.ts`); no backend integration.
5. No `conferences` app in backend.

## Phase 0 conclusion

Backend is substantially implemented and green (154 tests). Frontend is a
single-page demo with mock data. The highest-value next steps are: design
system tokens, a typed API client, multi-page routing, and wiring real APIs
before building the management panel and conferences module.
