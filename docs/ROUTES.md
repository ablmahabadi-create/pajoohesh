# PajouhNama — Routes (updated in R03)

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

No footer link points to a missing route. Public pages and submission forms (`/submit`, `/about`, `/help`, `/faq`, `/privacy`, `/terms`, `/accessibility`) are **not linked** until R09 builds them.

## Implemented page routes

| Route | Data source | Notes |
|---|---|---|
| `/[lang]` | `GET /opportunities/?page_size=3` (server) | Homepage: Header, Hero + 3D globe, Goals (real filter links), max 3 featured opportunities, max 3 upcoming conferences (not-implemented state until R08), Footer. No mock data. |
| `/[lang]/opportunities` | `GET /opportunities/` + `/countries/` + `/disciplines/` | Filters: `q`, `type` group, `collection_type`, `country`, `discipline`, `closing`, `ordering`, `page` |
| `/[lang]/opportunities/[id]/[slug]` | `GET /opportunities/{id}/` | Detail; 404 on missing |
| `/[lang]/opportunities/advanced` | `GET /opportunities/` | Accepted query params: `q`, `opportunity_type`, `collection_type`, `acceptance_status`, `country`, `discipline`, `deadline_after`, `deadline_before`, `min_amount`, `max_amount`, `ordering`, `page` |
| `/[lang]/search` | `GET /search/` | Bilingual search (q, mode, title_only, page) |
| `/[lang]/needs` and `/[lang]/needs/[id]` | `GET /needs/`, `/needs/{id}/` | List + detail |
| `/[lang]/conferences` | — | Honest “module not active yet” state (backend in R08); filters parse `scope`, `accepting` |
| `/[lang]/conferences/[id]` | — | Honest state until R08 |
| `/[lang]/conferences/calendar` | — | Month grid, no events until R08 |
| `/[lang]/atlas` | `GET /countries/`, `/disciplines/`, `/organizations/`, `/programs/` | Atlas overview |
| `/[lang]/atlas/countries` (+ `/[id]`) | `GET /countries/` | Countries |
| `/[lang]/atlas/organizations` (+ `/[id]`) | `GET /organizations/` | Organizations |
| `/[lang]/atlas/disciplines` | `GET /disciplines/` | Disciplines |
| `/[lang]/atlas/programs` | `GET /programs/` | Support programs |
| `/[lang]/login` | `POST /auth/login/` | Modes: login, register (`?mode=register`), reset (`?mode=reset`) |
| `/[lang]/workspace` (+ `saved`, `folders`, `compare`, `notes`, `planner`, `calendar`, `watchlist`, `searches`, `notifications`, `alerts`, `history`, `profile`, `settings`) | — | Static shells + sign-in gate; API wiring in R07 |
| `/[lang]/atlas-count?country=XX` | `GET /opportunities/?country=XX&page_size=1` | JSON count for the globe dialog |
| `/[lang]/admin/*` | admin endpoints | Admin console (redesign R10) |
| `/_not-found` | — | Branded bilingual 404 |

## Legacy redirects

| Old path | New destination |
|---|---|
| `/[lang]/demo` | `/[lang]` (mock showcase retired in R03) |
| `/[lang]/country/[id]`, `/[lang]/field/[id]`, `/[lang]/org/[id]` | `/[lang]/atlas/countries`, `/atlas/disciplines`, `/atlas/organizations` |
| `/[lang]/saved`, `/watch`, `/folder`, `/searches`, `/planner`, `/calendar`, `/alerts`, `/history`, `/profile`, `/settings`, `/compare` | matching `/workspace/*` route (`src/app/routes.ts`) |
| `/[lang]/directory`, `/org`, `/country`, `/field`, `/program`, `/local` | matching atlas page or home |
| `/[lang]/search?...` (production) | `/[lang]/opportunities?...` or `/needs?...` |
| `/[lang]/[kind]/[id]` (other kinds) | `/[lang]/opportunities` (see `src/app/[lang]/[kind]/page.tsx`) |

## Language handling

- `src/proxy.ts` rewrites language-less URLs to `/fa/...`.
- `/[lang]/layout.tsx` validates `fa` and `en` and sets `lang`/`dir`.
- The header language switcher preserves the current route, query string and hash (verified `/fa/opportunities?q=…` → `/en/opportunities?q=…`).
