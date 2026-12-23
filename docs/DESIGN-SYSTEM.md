# PajouhNama — Design System (R02)

Phase: R02 — Modern Research Platform Design System (frontend only)
Skill used: `ui-ux-pro-max` (`nextlevelbuilder/ui-ux-pro-max-skill`), cloned to
`/tmp/uiux` in this session and run with `python3 scripts/search.py`.

## 1. Skill output (real run)

```sh
python3 scripts/search.py \
  "Academic research discovery platform, grants, conferences, data-rich SaaS, \
   RTL Persian English, accessible, professional dashboard" \
  --design-system -p "PajouhNama"
```

Real highlights:

- **Pattern:** Portfolio Grid (visuals first, filter by category, fast loading).
- **Style:** Swiss Modernism 2.0 — grid system, modular, rational, clean, mathematical spacing.
  Light and dark both supported. Accessibility: contrast 4.5:1, keyboard, visible focus, reduced motion.
- **Suggested palette (generic):** Primary `#1E3A5F`, Secondary `#2563EB`, Accent `#A16207`,
  Background `#F8FAFC`, Foreground `#0F172A`, Card `#FFFFFF`, Border `#CBD5E1`.
- **Suggested typography:** EB Garamond / Crimson Text (academic serif display).

Supplementary queries:

- `--domain style "saas dashboard navigation rtl" --rtl` → `data-dense-dashboard`
  (`rtl_level: partial`: mirror layout but check tables, icons and charts), `bento-box-grid` (`rtl_level: full`).
- `--domain ux "data dense research dashboard filters table"` → tables must scroll
  horizontally or become cards on mobile; maps/canvases need a named region and a text alternative.

## 2. Accepted decisions

| Topic | Decision | Reason |
|---|---|---|
| Homepage identity | Keep the approved navy/teal identity already captured in `src/app/globals.css` + `src/app/spatial.css` (hero gradient, globe, palette, Vazirmatn/Inter, lighting, layout unchanged). | User brief: do not change the approved homepage hero, globe, palette, font, lighting or structure. |
| Theme files | `daybreak.css` and `mechanical.css` were imported in `[lang]/layout.tsx` *after* `globals.css` and replaced every token (`--bg`, `--teal`, `--surface` …) with a beige/brown palette. They overrode the approved brand and contradicted `spatial.css`. Both imports and files were removed. | CSS audit: last-loaded theme override wins; it replaced brand teal with `#813821` brown and navy headings with cream. |
| `fig.css` | Deleted. It had no importer (layout did not import it; `Universe.tsx` that uses `.fig*` classes is itself unreachable — left for dead-code cleanup with its phase). | "No CSS file removed without checking real dependencies": dependency checked; none. |
| Skill palette | Style (Swiss Modernism 2.0) and UX rules accepted. The generic navy/amber palette was **not** applied, because the brief fixes the approved brand palette (teal + deep navy). | Keep approved identity; tokens below derive from it. |
| Typography | Keep bundled **Vazir (Vazirmatn variable file)** for Persian + **Inter** for Latin. Serif display fonts from the skill were rejected (no offline font file; bilingual consistency). | Performance + offline + existing `@font-face`. |
| RTL | Follow `data-dense-dashboard` guidance (`rtl_level: partial`): mirror all layout with logical properties; keep numbers, dates, URLs and Latin titles inside `dir="ltr"` isolates; tables scroll horizontally. | RTL + LTR requirement. |
| Components | No new UI library, no Tailwind, no parallel API. Existing class-based components are kept; only patterns with real consumers were extracted (see §8). | Avoid duplicate systems and dead code. |

## 3. CSS file architecture (after R02)

| File | Loaded by | Role |
|---|---|---|
| `src/app/globals.css` | `[lang]/layout.tsx`, `global-not-found.tsx` | Fonts, design tokens (light/dark), base elements, homepage sections, form/control primitives, responsive rules, reduced-motion. |
| `src/app/spatial.css` | `[lang]/layout.tsx` | Spatial layer: depth/glass tokens, home hero/planet accents, shared page shells, panels, filters, tables, detail layout, shared surfaces. |
| `src/app/[lang]/admin/admin.module.css` | admin pages + `AdminShell` / `LoginPageClient` | Scoped CSS module for the admin console (visual redesign scheduled R10). |

Deleted: `daybreak.css`, `mechanical.css`, `fig.css`.

## 4. Tokens (single source of truth: `globals.css` `:root`)

### Colors

| Token | Light | Dark |
|---|---|---|
| `--teal` / `--color-primary` | `#007568` | `#5eead4` |
| `--teal-strong` / `--color-primary-strong` | `#007065` | `#007065` |
| `--teal-strong-hover` | `#005c53` | `#005c53` |
| `--tint` | `#e3f7f3` | `#163d42` |
| `--mint` | `#5eead4` | `#5eead4` |
| `--navy` | `#061c31` | `#061c31` |
| `--bg` / `--color-background` | `#f7f9fc` | `#07151f` |
| `--surface` / `--color-surface` | `#ffffff` | `#102531` |
| `--ink` / `--color-foreground` / `--color-heading` | `#102c43` | `#f1f5f9` |
| `--text` / `--color-muted-foreground` | `#506376` | `#b4c4cf` |
| `--line` / `--color-border` | `#e1e8ef` | `#294553` |
| `--danger` / `--color-error` | `#ae3824` | `#ffae98` |
| `--color-success` | `#15803d` | `#4ade80` |
| `--color-warning` | `#b45309` | `#fbbf24` |
| `--color-info` | `#1d4ed8` | `#60a5fa` |
| `--color-focus` / `--focus-ring` | `#0f6fd8` | `#7cc4ff` |

Dark mode is selected by `data-theme="dark"` **or** by `prefers-color-scheme: dark`
when `data-theme` is absent/`system`. Both blocks repeat only the raw values that change.

### Typography

| Token | Value |
|---|---|
| `--font-fa` | `Vazir, "Vazirmatn", sans-serif` (variable file, weights 100–900) |
| `--font-en` | `Inter, sans-serif` (variable file) |
| `--text-xs / sm / base / lg / xl` | `12 / 13 / 16 / 18 / 22px` |
| `--text-display` | `clamp(29px, 4vw, 56px)` |
| `--leading-tight / body / relaxed` | `1.5 / 1.7 / 1.95` |
| `--weight-regular / medium / semibold / bold / black` | `450 / 550 / 700 / 790 / 900` |

Rules for mixed content:

- **Digits:** Persian UI shows digits with `fa-IR` locale (`toLocaleString("fa-IR")`), English with `en`. Numeric displays (`.num`, `.stats b`, `.result-bar`, `.badge`, `.kv b`) use `font-variant-numeric: tabular-nums` so columns do not jump.
- **Dates:** always `formatDate()` in `src/lib/format.ts` (`Intl.DateTimeFormat`, `fa-IR` / `en`, UTC for API dates; Tehran today for "today" calculations).
- **Amounts:** format with the API currency when present, keep currency code Latin and isolated.
- **URLs / Latin tokens inside Persian text:** wrap in `<bdi>` or `.ltr-inline` (`direction:ltr; unicode-bidi:isolate;`) so the sentence order does not break.
- **Headings:** `h1` display clamp, `h2` `clamp(21px, 2.02vw, 30px)`, `h3` `19px` / `18px` inside cards; Persian line-height is higher than Latin (`html[lang="en"]` overrides tighten it).

### Spacing, radius, border, elevation

- Spacing scale (4px base): `--space-1..10` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px; `--space-section: clamp(38px, 5.5vw, 60px)`.
- Radius: `--radius-xs 8`, `--radius-sm 10`, `--radius-md 11` (controls), `--radius-lg 16`, `--radius-xl 20`, `--radius-2xl 22` (cards/panels), `--radius-pill 999`.
- Border: `--border-width: 1px` with `var(--line)`; accent borders use `color-mix(in srgb, var(--teal) 15%, var(--line))` (`--rim`).
- Elevation: `--elevation-1` (resting cards), `--elevation-2` / `--shadow` (raised), `--elevation-3` / `--lift` (hover lift). No heavy shadows; no decorative glassmorphism beyond the sticky header.

### Focus, motion, layout, z-index

- Focus: `:focus-visible` → `var(--focus-width)` (3px) solid `var(--focus-ring)`, offset 3px, applied globally and in `spatial.css`; never removed.
- Motion: `--duration-fast 180ms`, `--duration-base 220ms`, `--duration-slow 300ms`, `--ease-standard cubic-bezier(0.2,0.6,0.2,1)`; hover lifts are `translateY(-4px)` max; `prefers-reduced-motion: reduce` disables all animation/transition (verified: computed transition `0s`).
- Container: `--container: 1280px` (`.wrap` = `min(88%, 1280px)`), `--container-narrow: 720px`.
- Breakpoints (media queries cannot read CSS variables — documented values): `380`, `760`, `1000`, `1160`, `1200`, `1280`, `1440`, `1920` px. QA viewports: 375, 768, 1024, 1440, 1920.
- Z-index: `--z-dropdown 10`, `--z-bottom-nav 12`, `--z-toast 14`, `--z-header 15`, `--z-skip 90`. Native `<dialog>` uses the top layer.

### Data visualization

`--chart-1..6`: `#007568`, `#328eff`, `#9662ed`, `#ff9336`, `#06adde`, `#0f6fd8`
(teal first for the primary series; same hues on both themes, labels carry meaning so
color is never the only signal; sequential ramps, never rainbow for ordered data).

## 5. Component inventory (existing → status)

| Component / pattern | Where | Status |
|---|---|---|
| `PageShell` + `PageHead` | `src/components/PageShell.tsx` | Complete (internal pages with Header/Footer + breadcrumb + navy page-head) |
| `SiteShell` + `formatDate` | `src/components/SiteShell.tsx` | Complete (header with 4 links, theme toggle, language switch, mobile menu, site footer) |
| `Breadcrumb` | `src/components/Breadcrumb.tsx` | Complete, RTL/LTR separator |
| `OpportunityCard` | `src/components/opportunity-card.tsx` | Complete |
| `EmptyState` | `src/components/EmptyState.tsx` | Complete |
| `WorkspaceGate` | `src/components/workspace-gate.tsx` | Complete (signed-out prompt / signed-in note) |
| `StateNotice` | `src/components/StateNotice.tsx` | **New in R02**; used by opportunities, search, needs |
| Button (`.primary`, `.outline`, `.sm`) | `globals.css` + `spatial.css` | Complete; min-height 44px, visible hover/active/focus |
| Icon button (`.icon`, `.icon-btn`, `.language`) | `globals.css` + `spatial.css` | Complete, 40–44px targets, aria-label required |
| Input / Select / Textarea | `globals.css`, `spatial.css` `.page-main :is(input,select,textarea)` | Complete; 44px min height, label + error `.form-error` |
| SearchBox | homepage `.searchbox` + filter bars | Complete (combobox + suggestions + ⌘/Ctrl K) |
| Badge / StatusBadge | `.badge` + `.badge--success/--warning/--danger/--neutral` | CSS tones complete; status shown in `OpportunityCard`, result bars, need detail |
| Card / Panel | `.card`, `.panel`, `.panel-title`, `.panel-stack` | Complete (panels used by detail + workspace pages) |
| Detail layout | `.detail-layout`, `.kv` | **New in R02**; used by need and conference detail pages |
| FilterBar | `.filter-bar`, `.filter-field` | Complete |
| Pagination | `.pager` | Pattern complete (opportunities, search, needs, atlas) |
| Dialog / Drawer | native `<dialog>` + `.content`, `.wide` | Complete in homepage Atlas panel (not extracted: no other consumer yet) |
| Toast | `.toast` in `Atlas` state | Complete (homepage) |
| Tabs | `.tabs` + `aria-pressed` | Pattern in homepage; not extracted (R03/R04 scope) |
| MultiSelect, DatePicker, Checkbox, Radio, Switch, Tooltip, DataTable, Skeleton, ConfirmationDialog | — | **Not created in R02**: no consumer in the current pages (no forms that need them, no data table, no confirm flow). Native checkbox/radio are styled via `accent-color`; loading state uses `progress` + `.spinner`. Create them in the phase that has real consumers (R07/R10–R13). |

## 6. Shared CSS primitives added in R02 (`spatial.css`)

`.page-section`, `.panel`, `.panel-title`, `.panel-stack`, `.detail-layout`, `.kv`,
`.atlas-source`, `.notice--error`, `.notice--warning`, `.notice-title`, `.check-row`,
`.badge--success/warning/danger/neutral`, `.num`, `.ltr-inline`.

Removed `!important` that fought the global `svg.lucide[width="24"]` rule by lowering
that rule to `:where(...)` (zero specificity). Remaining `!important`: reduced-motion
reset and native dialog cursor (`grabbing`). `admin.module.css` keeps its module scope.

## 7. Accessibility verification (R02)

- Contrast (computed, WCAG 2.x): body ink on background 13.61:1 (light) / 16.87:1 (dark);
  muted text on surface 6.20 / 8.82; teal links on surface 5.61 / 10.67;
  white on primary button 5.99:1 (hover 7.91:1); focus ring on surface 4.90 / 8.41.
- Keyboard: Tab order on `/fa` starts at skip link → logo → nav → menu buttons → bell → theme; every stop shows `outline: solid 3px rgb(15, 111, 216)`.
- Reduced motion: `prefers-reduced-motion: reduce` → transitions `0s`, animations `none`.
- No horizontal overflow at 375/768/1024/1440/1920 in fa/en, light/dark (25 pages checked).
- Touch targets: primary/outline/inputs ≥ 44px; icon buttons 40–44px; header language/theme 40px (mobile 44px height).

## 8. Known issues / deferred to later phases

- Homepage still reads mock `catalog(today)` and the 3D globe palette comes from `globe.ts`/`instrument.ts` (antique instrument look) — homepage data is R03, globe is R05.
- On 375px the homepage globe overlaps the "search published listings" link (pre-existing; R03).
- Admin console uses a few emoji icons (eye toggle) and hardcoded colors; redesign is R10.
- Unreachable files `src/app/Universe.tsx`, `discovery.tsx`, `calendar.tsx` remain; `fig.css` was deleted with them in mind (no importer).
- No data tables or multi-step forms exist yet, so table/date-picker/switches are deferred (see §5).

## 9. R03 — Homepage content and navigation (frontend only)

Skill used: `ui-ux-pro-max` (`/tmp/uiux/.claude/skills/ui-ux-pro-max`) queried for navigation/IA/UX:

- `--domain ux "homepage information architecture navigation dropdown mega menu mobile drawer footer research platform"`
  → touch targets (WCAG 24px minimum, 44px used), back-button history must work, never color-only status.
- `--domain ux "navigation bar dropdown keyboard focus escape mobile drawer accordion"`
  → complete keyboard navigation, visible focus inside modal controls, logical tab order.
- `--domain style "research discovery platform navigation header footer"` → platform navigation styles were
  native/glass inspired; rejected as a redesign of the approved header.

Accepted decisions:

| Topic | Decision |
|---|---|
| Homepage structure | Unchanged approved look: Header, Hero + globe, Goals, max 3 featured opportunities, max 3 upcoming conferences, Footer. No extra value-prop section was needed. |
| Header navigation | Six top-level items from `src/app/menu.ts`: خانه، فرصت‌های پژوهشی، نیازهای پژوهشی، همایش‌ها، کاوش علمی، میزکار من. Four subtle single-column dropdowns (`.drop`, 235px) with 5–7 short links. Same glass header, logo, buttons and colours. |
| Desktop spacing | Nav gap tightened (`clamp(10px,1.15vw,20px)`, 14px text, 13px for English) and the hamburger takes over below 1181px so the six items never collide. Only the active top-level link keeps the teal underline. |
| Mobile | Existing hamburger opens a start-side drawer (`.drawer-backdrop` + `.mobile-drawer`, 360px max) with accordion groups, logo + close button, language/theme tools. Focus moves to the close button, Tab is trapped, Escape closes and returns focus to the hamburger, `body.drawer-open` blocks page scroll. `prefers-reduced-motion` removes the animation. |
| Bottom bar | Kept the 5-icon mobile bar; buttons became real links (Home, Opportunities, Saved, Planner, Account). Active item uses `aria-current="page"`. |
| Real data | Homepage no longer imports the mock catalog. Search submits to `/[lang]/opportunities` with real `q`, `type`, `collection_type` filters; goals link to real filtered routes; globe selection shows a live count from `/[lang]/atlas-count` and links to `/opportunities?country=XX` and `/atlas/countries`. |
| Honest states | Featured opportunities: “service unreachable” (status 0), “service error” (status ≥ 400 with code), success with zero records, and records. Conferences: explicit “module not active yet” (R08). |
| Footer | Four real link groups (Explore, Atlas, Workspace, Account & search); mock/demo wording removed; “Back to top” targets `#main` which exists on every shell. |
| Dead code | Removed `panel.tsx`, `discovery.tsx`, `calendar.tsx`, `Universe.tsx`, `research-routes.ts`; `catalog.ts` keeps only label helpers and globe constants; `[lang]/demo` and legacy `[kind]/[id]` routes redirect to real pages. |
| Smaller shell | `StateNotice`/`.notice` remain the error pattern; homepage states use muted status paragraphs so the approved homepage look stays intact. |

Screenshot comparison: `qa/r03/before-*` vs `qa/r03/after-*` (1440, 375, fa/en, desktop dropdown, mobile drawer and accordion, globe dialog).

## 10. R04 — Discovery and search UI (frontend only)

Skill queries used (ui-ux-pro-max):
- `--domain ux "search autocomplete suggestions no results empty state"` → debounce, abort stale requests, clear recent searches, keyboard navigation.
- `--domain ux "filter chips reflow mobile drawer sticky sidebar"` → removable chips, drawer under 1024px, sticky desktop sidebar.
- `--domain style "research discovery results cards eligibility"` → card priority order and quiet status badges.

Discovery components added:
- `DiscoverySearch`, `FilterPanel`, `FilterDrawer`, `ActiveFilters`, `ResultsToolbar`, `DiscoveryPagination`, `ScrollMemory`, `RetryButton`, `BackLink`, `DiscoverySkeleton`, `OpportunityExplorer`, `SaveSearchButton` in `src/components/discovery/`.
- `OpportunityCard` (rewritten): organization → title → type → country → discipline → amount → deadline + days left → status; one status badge; secondary icon actions save/compare/share/details with tooltips.
- `OpportunityActions`: save/compare/share/details with auth-aware state and `pj-actions-change` sync.
- `EligibilityChecker`: real `POST /eligibility/check/` form and result rendering; no fabricated verdict.

Patterns:
- URL query is the single source of truth (`parseQuery` / `toUrlParams` / `pageUrl`); filters are shareable and back/forward safe.
- Search suggestions use real `/search/suggestions/` with 220ms debounce, AbortController and request-id stale guard; recent searches stay in `atlas-recent`.
- Facets come from `/opportunities/` and `/search/facets/`; discipline/organization facet names are mapped to IDs through `/disciplines/` and `/organizations/`.
- Save/compare use real workspace APIs when signed in; otherwise redirect to login. Share uses `navigator.share` or clipboard.
- Detail page uses `PageShell`, bilingual + Gregorian dates, sticky desktop sidebar, mobile main actions, similar opportunities by discipline → country → type.
- Skeletons, network errors with retry, smart empty state, scroll restore and real HTTP 404 are implemented.
- Same-origin `/api/v1/*` proxy and trailing-slash handling support browser calls without localhost assumptions.
