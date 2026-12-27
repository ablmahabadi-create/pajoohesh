# R10 PARTIAL — release verification outstanding

Baseline main 8a83d8edcca000bebc9711955e14274a15478de2; see baseline.md, research.txt and ../../docs/ADMIN-DESIGN-SYSTEM.md. Source changes confined to existing admin routes/components. No public UI source, API, database, Django admin or R11 changes. Public visual parity not tested.

Implemented localized shell, mobile disclosure, theme switcher, username/email login, users and audit pages, role/status detail translations, session/profile response guards. Dashboard links to users, user details and audit using validated paginated totals. No invented activity. Access gated on shell mount; backend must enforce individual requests.

## Checks

See tests.log for exact commands, exit codes and excerpted output. npm ci --prefer-offline --no-audit --fetch-retries=1 failed (registry HTTP 429). Typecheck missing Next and Node types, lint missing eslint/config, production build missing next, integrated browser missing playwright-core/index.js. Python 3.11 without Django, Django 6 requires 3.12+; pip install uv failed integrity verification. No hash bypass. Backend checks, suite and permission gate BLOCKED.

node qa/r10/preview.cjs passed isolated Chromium login checks. Harness uses sandbox-specific esbuild, React and Playwright paths with Next routing replaced, no credentials or API submissions. Screenshots login-{fa,en}-{360,390,768,1366,1440,1920}-{light,dark}.png. Reviewed contact sheet: no obvious clipping, no corrective change indicated. DOM checks: direction/theme, password visibility, empty submit focus, horizontal overflow. Not WCAG certification. git diff --cached --check clean before report.

## Remaining

Run full Next/Django locally with isolated admin account. No before captures or authenticated screenshots. Check role matrix, mutations, API states, refresh/expiry, all routes and viewport combinations, keyboard, contrast, screen reader and public regression. Mobile navigation is a disclosure, not an overlay drawer; desktop collapse pending. Error taxonomy not complete across detail/profile/session screens. The protected dashboard and its recent-user ordering require live verification. Keep R10 open. Archive HEAD is recorded in ZIP comment; remote delivery must be confirmed independently.
