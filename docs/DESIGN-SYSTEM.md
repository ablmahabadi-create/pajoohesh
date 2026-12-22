# PajouhNama — Design System (Phase 1)

## Tooling

Design direction generated with the installed `ui-ux-pro-max` skill:

```
python .../ui-ux-pro-max/scripts/search.py \
  "Premium bilingual academic research discovery platform, global research grants, \
   scientific conferences, research intelligence, international funding opportunities, \
   elegant editorial design, trustworthy institutional identity, clean navigation, \
   modern interactive 3D globe, Persian RTL and English LTR, accessible professional dashboards" \
  --design-system -p "PajouhNama"
```

Skill output (verbatim highlights):

- **Style:** Swiss Modernism 2.0 — grid system, modular, rational, clean, mathematical spacing.
- **Palette:** Primary `#1E3A5F`, Secondary `#2563EB`, Accent/CTA `#A16207`,
  Background `#F8FAFC`, Foreground `#0F172A`, Card `#FFFFFF`, Muted `#E9EEF5`,
  Muted Foreground `#475569`, Border `#CBD5E1`, Destructive `#DC2626`, Ring `#1E3A5F`.
- **Typography:** Crimson Pro / Atkinson Hyperlegible (academic, readable).
  Because the product is bilingual FA/EN, we keep the already-bundled local
  **Vazirmatn** (Persian) + **Inter** (Latin) for performance and offline use,
  and reserve a serif stack for editorial display headings.
- **Effects:** 12-column grid, 1rem gap, clear hierarchy.
- **Avoid:** low hierarchy, no publication filtering, cluttered visuals.

## Chosen direction

**Academic Editorial + Swiss Modernism 2.0** — institutional navy primary,
controlled amber accent, cool neutral surfaces. Chosen over "Contemporary
Research" (purple) and "Premium Minimalism" (graphite) because it best conveys
academic trustworthiness while staying calm next to the 3D globe and dashboards.

## Semantic tokens (implemented in `src/app/globals.css`)

| Token | Light | Dark |
|---|---|---|
| `--color-primary` | `#1E3A5F` | `#7DA2CE` |
| `--color-secondary` | `#2563EB` | `#60A5FA` |
| `--color-accent` | `#A16207` | `#D9A441` |
| `--color-background` | `#F8FAFC` | `#0B1220` |
| `--color-surface` | `#FFFFFF` | `#111A2B` |
| `--color-elevated` | `#FFFFFF` | `#17263C` |
| `--color-foreground` | `#0F172A` | `#F1F5F9` |
| `--color-muted-foreground` | `#475569` | `#B4C4CF` |
| `--color-border` | `#CBD5E1` | `#2A3A52` |
| `--color-success` | `#15803D` | `#4ADE80` |
| `--color-warning` | `#B45309` | `#FBBF24` |
| `--color-error` | `#DC2626` | `#F87171` |
| `--color-info` | `#2563EB` | `#60A5FA` |
| `--color-focus` | `#1E3A5F` | `#93C5FD` |

Legacy aliases (`--bg`, `--surface`, `--ink`, `--text`, `--line`, `--teal`,
`--tint`, `--mint`, `--danger`, `--navy`) are mapped onto the new tokens so
existing components adopt the palette without a rewrite.

## Scales

- **Typography:** base 16px / 1.7; display `clamp(30px, 4vw, 56px)`;
  h2 `clamp(21px, 2vw, 30px)`; h3 19px; small 13px. Line-height 1.5–1.7.
- **Spacing:** 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64.
- **Radius:** 8 (small) / 11 (controls) / 16 (cards) / 999 (pills).
- **Shadows:** `0 12px 40px rgb(15 23 42 / 0.08)`.
- **Breakpoints:** 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920.
- **Motion:** 180–220ms ease; respect `prefers-reduced-motion`.
- **Focus:** 3px solid `--color-focus`, 3px offset.

## Globe colors

- Ocean `#0B2A4A`, land `#1E4E79`, highlighted land `#1E3A5F`,
  selected/active land `#A16207`, rim glow `#60A5FA`.

## Rules

- No raw hex in components; use CSS variables / semantic tokens.
- Use Lucide SVG icons only; no emoji as icons.
- Interactive targets ≥ 44×44px (desktop ≥ 40px for dense toolbars).
- Visible focus states; keyboard operable; reduced motion honored.
