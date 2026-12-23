# PajouhNama — Design Reference

Quick reference for building new screens. Full token tables and decisions: `docs/DESIGN-SYSTEM.md`.

## Core building blocks

| Pattern | Class / component | Notes |
|---|---|---|
| Container | `.wrap` | `min(88%, 1280px)`; already applied by `PageShell` / `SiteShell` main |
| Page shell | `PageShell`, `PageHead` | Internal pages: Header/Footer + breadcrumb + navy page-head |
| Site shell | `SiteShell` | Alternate shell for login and needs (4-link header, theme + language) |
| Panel / card | `.panel`, `.panel-title`, `.panel-stack`, `.card` | Use `.panel` for content sections; `.card` for grid items |
| Detail layout | `.detail-layout`, `.kv` | Main column + sticky side panel (stacks on ≤760px) |
| Notice / status | `StateNotice` or `.notice` + `.notice--error/--warning` | `role="alert"` for errors, `role="status"` otherwise |
| Buttons | `.primary`, `.outline`, `.sm` | 44px min height, 11–13px radius, visible hover + focus |
| Icon button | `.icon`, `.icon-btn` | Always pass `aria-label`; 40–44px |
| Inputs | `.filter-field`, `.filter-bar`, `.check-row`, `.auth-form` | Labels required; errors use `.form-error` |
| Badge | `.badge` + `.badge--success/--warning/--danger/--neutral` | Tabular numbers |
| Breadcrumb | `Breadcrumb` | Pass `crumbs` to `PageShell` |
| Empty state | `EmptyState` | Honest message + one reset link |
| Pagination | `.pager` | Previous/Next links with `aria-label` |
| Dialog | native `<dialog>` + `.content` | Homepage Atlas panel; mobile becomes bottom sheet |
| Toast | `.toast` | Managed by `Atlas` state |

## Typography & colors

- Brand teal `var(--teal)` (`#007568` light / `#5eead4` dark), strong teal `var(--teal-strong)` for filled buttons (white text contrast 5.99:1).
- Deep navy `var(--navy)` for the footer and hero/page-head gradients.
- Background `var(--bg)` (#f7f9fc light / #07151f dark), surfaces `var(--surface)`.
- Body text `var(--ink)` / muted `var(--text)`; never raw hex in components — use the tokens in `docs/DESIGN-SYSTEM.md`.
- Fonts: Vazir (Persian) + Inter (Latin); `html[lang="en"]` tightens heading line-height.
- Icons: Lucide only (`size` 14–20), no emoji icons.

## Rules

- RTL and LTR: logical properties only (`margin-inline`, `inset-inline`, `padding-inline`).
- Mixed content: `<bdi>` / `.ltr-inline` for Latin words, URLs and numbers inside Persian text.
- Focus: never remove `:focus-visible`; ring colour is `var(--color-focus)`.
- Motion: 180–220ms ease; honor `prefers-reduced-motion`; no animated layout shifts.
- One theme source: do **not** add new override stylesheets in `layout.tsx`.

## Navigation (R03)

- Single nav source: `src/app/menu.ts` (`NAV`, `FOOTER_GROUPS`, `BOTTOM_LINKS`). Add a link only when its route exists.
- Desktop dropdown: `<button aria-expanded aria-haspopup="true" aria-controls>` + `.drop[role="menu"]` of `<Link role="menuitem">`. ArrowDown/ArrowUp/Home/End move inside the menu; Escape closes and returns focus to the trigger; outside click closes.
- Top-level state: `aria-current="page"` on direct links, `data-active="true"` on dropdown triggers. The teal underline is reserved for the current direct link.
- Mobile drawer: `.drawer-backdrop` > `.mobile-drawer[role="dialog"][aria-modal="true"]` with accordion buttons (`.drawer-toggle`, `.drawer-sub`) and `body.drawer-open` scroll lock. Focus moves in, Tab is trapped, Escape closes, focus returns to the hamburger.
- Language switch: `Preferences` keeps path, query and hash; never build a language link from a hardcoded page.
- Homepage major sections use `id="home"`, `id="goals"`, `id="featured"`, `id="conferences"`; the skip link is `#main` everywhere.
