# PajouhNama — QA Report

Date: 2026-12-21

All results below were executed in this session. Statuses: PASS / FAIL / BLOCKED / NOT RUN.

## Automated checks

| Check | Command | Result |
|---|---|---|
| Frontend TypeScript | `npm run typecheck` | PASS |
| Frontend ESLint | `npm run lint` | PASS (8 pre-existing errors fixed in `global-not-found.tsx`) |
| Frontend production build | `npm run build` | PASS (40 static pages + dynamic routes) |
| Backend Django check | `DB_ENGINE=sqlite python manage.py check` | PASS |
| Backend test suite | `DB_ENGINE=sqlite python manage.py test` | PASS (154 tests) |

## Scenario matrix

| Scenario | Status | Notes |
|---|---|---|
| Real login/register | NOT RUN | Login page wired to `/auth/login/`; register/OTP UI not built |
| Password reset | NOT RUN | Backend endpoints exist; no UI |
| Persian/English search | BLOCKED | `/[lang]/opportunities` calls API `search` param; backend must be running to verify end-to-end |
| Filter persistence in URL | NOT RUN | Only search + page params implemented |
| Opportunity detail | BLOCKED | Page implemented; live API verification requires running backend |
| Conference list/filter | BLOCKED | No backend conferences module yet |
| Save opportunity / conference | NOT RUN | Workspace not wired |
| Planner / reminders | NOT RUN | Workspace not wired |
| Persian calendar | NOT RUN | Existing demo calendar not verified against real data |
| Globe country selection | NOT RUN | Existing demo globe; WebGL opt-in still pending |
| Atlas without WebGL | NOT RUN | Atlas page lists countries; globe fallback unchanged |
| No initial Three.js download | NOT RUN | Homepage globe still mounts dynamically on load |
| Admin create/publish | NOT RUN | Management panel not built |
| Concurrent edit conflict (409) | NOT RUN | Backend supports; no UI |
| Import & rollback | NOT RUN | Backend supports; no UI |
| API error handling | PASS | New pages render explicit error state when API unreachable |
| Refresh / Back / Forward | NOT RUN | Needs browser E2E |
| Language switch preserving page | PASS | New pages link to same route in other language |
| Internal links check | NOT RUN | Needs crawler/E2E |

## Known gaps

- Homepage still uses mock `catalog.ts` data.
- WebGL still initializes on mount instead of explicit opt-in.
- Conferences module, workspace, management panel, public pages not implemented.
- Playwright E2E (`npm run test:browser`) not executed in this session.
