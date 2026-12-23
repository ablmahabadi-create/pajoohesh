# PajouhNama — Development Rules (Permanent)

These rules are permanent guidelines for all future development on the PajouhNama project.

## Visual Design

- **Preserve existing design**: The current visual design of the homepage must not be redesigned. All existing color palettes, gradients, typography, spacing, border-radius, shadows, and icon styles must remain unchanged.
- **Use installed skill**: The `ui-ux-pro-max` skill provides the design system. Any new pages must adhere to the tokens and rules defined in `docs/DESIGN-SYSTEM.md`.
- **No new color palette**: Do not create a new color palette or design system. Use the existing semantic tokens in `src/app/globals.css`.
- **No raw hex in components**: Use CSS variables / semantic tokens only (per DESIGN-SYSTEM.md rule).

## Architecture

- **Frontend First**: All UI work must be completed before backend integration tasks begin for the corresponding feature.
- **Multi-page routing**: Use the Next.js `#[lang]` pattern (`src/app/[lang]/...`). All new pages must support both Farsi (`fa`) and English (`en`) locales.
- **No dead code**: Every component, page, or API integration must have a clear purpose and be tested. Dead code must be removed.
- **No unnecessary re-renders**: Performance must be considered; avoid re-fetching data on every render.

## Homepage Rules (Phase P01)

- **Header must remain unchanged**: The current Header component structure, links, and styling must not be modified.
- **Hero must remain unchanged**: The Hero section with its background gradient, sky, curve, globe, and pitch text must not be redesigned.
- **Maximum 3 featured opportunities**: Only the "Featured opportunities" section with maximum 3 items. Use the existing `Previews` component.
- **Maximum 3 conferences**: Only the "Upcoming conferences" section with maximum 3 items. Use the existing `Conferences` component.
- **One short additional section optional**: If needed, add one short section (e.g. stats, but keeping the existing visual style).
- **Remove from homepage, not delete**: Sections like advanced filters, full search results, full lists must be moved to independent pages, not deleted from the codebase.
- **Links must work**: All links on the homepage must navigate to the correct routes (even if those routes currently show empty states).

## Language Support

- **Persian and English**: All pages, components, and content must support both `fa` (RTL) and `en` (LTR) locales.
- **Direction handling**: `html[lang="en"]` and `html[lang="fa"]` CSS rules in `globals.css` must not be removed or altered.
- **Language switcher**: The existing language switcher in the Header must continue to work on all pages.

## State & Data

- **LocalStorage preservation**: System management state (saved items, comparisons, reminders, user profile data) in LocalStorage must be preserved. Do not clear or reset user data.
- **No backend changes for P01**: This phase is frontend-only. Do not modify Django models, migrations, or APIs.
- **Mock data replacement**: Wherever mock `catalog.ts` data is used, plan to replace with real API calls in later phases, but for P01, the existing data handling pattern must be maintained.

## Development Process

- **Run tests after changes**: Always run `npm run typecheck`, `npm run lint`, and `npm run build` after any frontend changes.
- **Git workflow**: Work only on `main` branch. Create logical commit groups and push to `origin/main` when ready. Do not force push or delete previous commits.
- **Document progress**: Update `PROJECT-STATUS.md` and `DEVELOPMENT-CHECKLIST.md` at the end of each phase.
- **Create docs/DESIGN-REFERENCE.md**: This file becomes the reference for all future pages. It must contain extracted design tokens, colors, typography, components, and patterns from the current implementation.
- **Do not auto-enter next phase**: Wait for explicit instruction to move to the next phase. Do not automatically progress.

## Technical Rules

- **Next.js 16 app router**: All new pages must use the `src/app/[lang]/page.tsx` pattern.
- **Tailwind-free CSS**: The project uses custom CSS in `globals.css` with semantic tokens. Do not add Tailwind.config or Tailwind directives.
- **Three.js opt-in**: The 3D globe must not auto-initialize on page load. It must be gated behind explicit user action (this was reverted for the homepage but is a permanent rule for new pages).
- **Accessibility**: WCAG 2.2 AA compliance must be maintained. Keyboard navigation, focus states, and reduced motion preferences must be honored.
- **Focus visible**: The existing `:-focus-visible` styles in `globals.css` must not be removed.

## Development Cycle 2 — Permanent Rules

- **Preserve the approved homepage design**: Do not redesign the homepage without explicit instruction.
- **UI/UX Pro Max for all visual changes**: Use the `ui-ux-pro-max` skill for every visual/UI change. If the skill is unavailable, report it explicitly.
- **No dead code**: Remove unused, duplicate, or unreachable files and components. No `react-router-dom` or other non-project framework code.
- **No unnecessary rewrites**: Edit existing files first; do not rewrite working code without a verified reason.
- **No parallel APIs**: Use existing backend endpoints and the central API client; do not create duplicate API layers.
- **Use real data**: Production pages must use real API data; mock data is only for explicit demos and must not be reachable from production routes.
- **RTL and LTR**: Every page and component must support `fa` (RTL) and `en` (LTR).
- **Accessibility**: Keep WCAG 2.2 AA, keyboard navigation, focus states, and reduced motion.
- **Preserve user data**: Never clear or reset existing user data (localStorage/sessionStorage/server data) without migration.
- **Real testing**: Record real command results; do not hide errors with `ignoreBuildErrors`, disabled ESLint, or skipped assertions.
- **Update checklist every phase**: Update `DEVELOPMENT-CHECKLIST.md` and `PROJECT-STATUS.md` with acceptance criteria and evidence at the end of each phase.
- **Work only on `main`**: No force push, no destructive reset, no deleting other people's changes; do not create new branches.
- **Stop after each phase**: Do not start the next phase until explicitly instructed.