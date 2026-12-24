# PajouhNama — Routes (updated in R09)

All routes are bilingual: `/<lang>` where `<lang>` is `fa` (RTL) or `en` (LTR).
Language-less URLs are rewritten to `/fa/...` by `src/proxy.ts`.

## Main navigation (single source: `src/app/menu.ts`)

| Top-level item | Href | Submenu (real routes only) |
|---|---|---|
| خانه / Home | `/[lang]` | — |
| فرصت‌های پژوهشی / Opportunities | `/[lang]/opportunities` | همه فرصت‌ها `?`, گرنت‌ها `?type=grants`, فرصت مطالعاتی `?type=study`, فلوشیپ `?type=fellowships`, دکتری و پسادکتری `?type=phd_postdoc`, نزدیک به پایان `?closing=30`, جست‌وجوی پیشرفته `/opportunities/advanced` |
| نیازهای پژوهشی / Research needs | `/[lang]/needs` | — |
| همایش‌ها / Conferences | `/[lang]/conferences` | همه, ملی `?scope=national`, بین‌المللی `?scope=international`, پذیرش مقاله `?accepting=papers`, تقویم `/conferences/calendar` |
| کاوش علمی / Research atlas | `/[lang]/atlas` | اطلس, کشورها `/atlas/countries`, سازمان‌ها `/atlas/organizations`, رشته‌ها `/atlas/disciplines`, برنامه‌های حمایتی `/atlas/programs` |
| میزکار من / My workspace | `/[lang]/workspace` | نمای کلی, ذخیره‌ها `/saved`, تقویم `/calendar`, برنامه‌ریز `/planner`, مقایسه `/compare`, یادداشت‌ها `/notes`, اعلان‌ها `/notifications` |

Header extras: notifications bell → `/[lang]/workspace/notifications`; primary button «کاوش فرصت‌ها / Explore» → `/[lang]/opportunities`; language switch keeps the current path, query string and hash.

## Footer (same source, `FOOTER_GROUPS`)

| Group | Links |
|---|---|
| کاوش / Explore | فرصت‌های پژوهشی, نیازهای پژوهشی, همایش‌ها, کاوش علمی |
| اطلس / Atlas | کشورها, سازمان‌ها, رشته‌ها, برنامه‌های حمایتی |
| میزکار / Workspace | نمای کلی, ذخیره‌ها, تقویم, برنامه‌ریز, اعلان‌ها |
| حساب و جست‌وجو / Account & search | ورود `/login`, ثبت‌نام `/login?mode=register`, بازیابی رمز `/login?mode=reset`, جست‌وجوی پیشرفته `/opportunities/advanced` |

All footer links point to existing routes. R09 added a public-links row under the footer groups (rendered by both `Footer` in `navigation.tsx` and `SiteShell.tsx` via `PUBLIC_LINKS` in `src/lib/content.ts`): درباره پژوه‌نما `/about`, راهنما `/help`, پرسش‌های متداول `/faq`, روش‌شناسی `/methodology`, منابع `/sources`, پوشش داده‌ها `/coverage`, مشارکت `/submit`, گزارش خطا `/corrections`, تماس `/contact`, حریم خصوصی `/privacy`, شرایط استفاده `/terms`, دسترس‌پذیری `/accessibility`.

## Implemented page routes

| Route | Data source | Notes |
|---|---|---|
| `/[lang]` | `GET /opportunities/?page_size=3` + `GET /conferences/?collection=upcoming&page_size=3` (server) | Homepage: Header, Hero + 3D globe, Goals (real filter links), max 3 featured opportunities, max 3 upcoming conferences (R08 real cards with honest states), Footer. No mock data. |
| `/[lang]/opportunities` | `GET /opportunities/` + `/countries/` + `/disciplines/` + `/organizations/` | R04 filters, facets, active chips, grid/list, sort, pagination, skeletons, errors; query params: `q`, `type`, `collection`, `status`, `country`, `discipline`, `organization`, `currency`, `deadline_from`, `deadline_to`, `amount_min`, `amount_max`, `career_stage`, `academic_degree`, `co_funding`, `validity`, `ordering`, `page`, `view` |
| `/[lang]/opportunities/[id]/[slug]` | `GET /opportunities/{id}/` | Full detail, sticky sidebar, eligibility checker, similar opportunities; real HTTP 404 on missing; bilingual + Gregorian dates |
| `/[lang]/opportunities/advanced` | `GET /opportunities/` | Full filter set as above; drawer on mobile |
| `/[lang]/search` | `GET /search/` + `GET /search/facets/` + `GET /search/suggestions/` | Bilingual search, mixed opportunity/need/conference cards (R08), related concepts, save search, view toggle; query params: `q`, `mode`, `title_only`, filters, `page`, `view` |
| `/[lang]/needs` and `/[lang]/needs/[id]` | `GET /needs/`, `/needs/{id}/` | List + detail |
| `/[lang]/conferences` | `GET /conferences/` (+ `/countries/`, `/disciplines/`) | R08 list: search, filters, poster cards, grid/list view, category tabs (national, international, open_paper, closing_soon, upcoming, archive), active chips, pagination; query params: `q`, `collection`, `scope`, `attendance_mode`, `event_type`, `country`, `discipline`, `organization`, `index`, `is_extended`, `accepting`, `ordering`, `page`, `view` |
| `/[lang]/conferences/[id]` | `GET /conferences/{id}/` + similar conferences | R08 detail: large poster, intro, topics, timeline + extension history, fees, contact, indexing (verified vs organizer claim), submission conditions, organizers/sponsors, files/sources, official links, similar conferences, workspace actions, error report form; real 404 when not published/missing; ICS at `/api/v1/conferences/{id}/ics/` |
| `/[lang]/conferences/calendar` | `GET /conferences/calendar/?month=YYYY-MM` | R08 real monthly calendar: deadlines/registration/event/result chips, month navigation (`?m=`), day details, ICS links per conference |
| `/[lang]/atlas` | `GET /countries/`, `/disciplines/`, `/organizations/`, `/programs/`, `/conferences/?page_size=1` | Atlas overview including conferences section (R08) |
| `/[lang]/atlas/countries` (+ `/[id]`) | `GET /countries/` (+ `GET /conferences/?country=ISO`) | Countries; detail page shows conference links/cards (R08) |
| `/[lang]/atlas/organizations` (+ `/[id]`) | `GET /organizations/` (+ `GET /conferences/?organization=ID`) | Organizations; detail page shows conference links/cards (R08) |
| `/[lang]/atlas/disciplines` | `GET /disciplines/` | Disciplines; each row links to `/[lang]/conferences?discipline=ID` (R08) |
| `/[lang]/atlas/programs` | `GET /programs/` | Support programs |
| `/[lang]/login` | `POST /auth/login/` | Modes: login, register (`?mode=register`), reset (`?mode=reset`) |
| `/[lang]/workspace` (+ `saved`, `folders`, `compare`, `notes`, `planner`, `calendar`, `watchlist`, `searches`, `notifications`, `alerts`, `history`, `profile`, `settings`, `security`) | `/api/v1/me/*` | R07 real workspace: dashboard, saved, folders, compare, notes, planner, calendar (+ICS), watchlist, alerts, searches, notifications, history, profile/settings/security; R08 saved conferences section + conference links on calendar/planner/folders/notes |
| `/[lang]/about`, `/[lang]/help`, `/[lang]/methodology` | Static bilingual content (`src/lib/content.ts`) | R09 readable content layout (`ContentPage`): intro, sticky table of contents, prose sections; no invented statistics or contact details. |
| `/[lang]/faq` | Static FAQ data (`FAQ_ITEMS`) | R09 native `<details>` accordion with 7 bilingual questions and links to contact/help/methodology. |
| `/[lang]/sources` | `GET /sources/?search=&page=&page_size=18` (public visibility only) | R09 server page: search, source cards (owner, category, country, coverage, last check, website/listing links), real error/empty states, pagination. |
| `/[lang]/coverage` | Live counts from `/opportunities/`, `/needs/`, `/conferences/`, `/organizations/`, `/countries/`, `/disciplines/`, `/programs/`, `/sources/` | R09 server page: live public counts, per-card `Unavailable` on API failure, explanation of counting rules and cache windows. |
| `/[lang]/privacy`, `/[lang]/terms`, `/[lang]/accessibility` | Static draft text (`src/lib/content.ts`) | R09 draft legal/accessibility pages with a visible "Draft — not legally reviewed" notice. |
| `/[lang]/submit` | Static hub | R09 contribution hub linking all forms plus process explanation. |
| `/[lang]/submit/[kind]` (`opportunity`, `need`, `conference`, `source`) | `POST /submissions/opportunity-suggestions/` or `POST /submissions/record-suggestions/`; tracking `GET /submissions/{code}/` / `GET /submissions/record-suggestions/{code}/` | R09 multi-step client forms (validation, preview, consent, busy/duplicate guard, real server result, tracking code + status lookup). SSG shell with `generateStaticParams`; unknown kind → real 404. |
| `/[lang]/corrections` | `POST /corrections/` (error report or correction request, optional `?opportunity=`/`?conference=` UUID target); tracking `GET /corrections/{code}/` | R09 mode tabs (گزارش خطا / درخواست اصلاح), 4-step form with preview, field/server/offline errors, tracking result and status lookup. |
| `/[lang]/contact` | `POST /contact/` | R09 support message form (2 steps with preview), real success panel; page states honestly that no public phone, postal address or email is published. |
| `/[lang]/[kind]` legacy | `legacyRedirects` in `src/app/routes.ts` | `guide` now redirects to `/[lang]/help`; unknown kinds return real HTTP 404. |
| `/[lang]/atlas-count?country=XX` | `GET /opportunities/?country=XX&page_size=1` | JSON count for the globe dialog |
| `/[lang]/admin/*` | admin endpoints | Admin console (redesign R10) |
| `/_not-found` | — | Branded bilingual 404 |

## Legacy redirects

| Old path | New destination |
|---|---|
| `/[lang]/demo` | `/[lang]` (mock showcase retired in R03) |
| `/[lang]/guide` | `/[lang]/help` (R09) |
| `/[lang]/country/[id]`, `/[lang]/field/[id]`, `/[lang]/org/[id]` | `/[lang]/atlas/countries`, `/atlas/disciplines`, `/atlas/organizations` |
| `/[lang]/saved`, `/watch`, `/folder`, `/searches`, `/planner`, `/calendar`, `/alerts`, `/history`, `/profile`, `/settings`, `/compare` | matching `/workspace/*` route (`src/app/routes.ts`) |
| `/[lang]/directory`, `/org`, `/country`, `/field`, `/program`, `/local` | matching atlas page or home |
| `/[lang]/search?...` (production) | `/[lang]/opportunities?...` or `/needs?...` |
| `/[lang]/[kind]/[id]` (other kinds) | `/[lang]/opportunities` (see `src/app/[lang]/[kind]/page.tsx`) |

## Language handling

- `src/proxy.ts` rewrites language-less URLs to `/fa/...` and skips `/api`.
- Browser API calls use the same-origin `/api/v1/*` rewrite in `next.config.ts` (destination preserves the trailing slash).
- `/[lang]/layout.tsx` validates `fa` and `en` and sets `lang`/`dir`.
- The header language switcher preserves the current route, query string and hash (verified `/fa/opportunities?q=…` → `/en/opportunities?q=…`).
