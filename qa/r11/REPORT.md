# R11 — Partial acceptance

Existing admin: /fa/admin/content and /en/admin/content. List, create and edit basic opportunity and conference fields. Save includes version; after 409 copy unsaved text before reload. Permanent deletion requires Admin or Super Admin, a matching version and an unpublished draft without cascading deletes. Existing editorial read/write access for Editors is unchanged. Published items remain protected from direct edits. No migration.

Local only: set DEV_LOGIN_USER and DEV_LOGIN_PASSWORD in the frontend .env.local to an existing local admin account. Use a loopback NEXT_PUBLIC_API_BASE_URL ending in /api/v1 without trailing slash. Restart npm run dev. Never expose the development server to other users. Do not commit credentials.

Verification: node --test qa/r11/login.test.mjs passed. Backend manage.py check and manage.py test common.test_drafts opportunities conferences passed (102 tests; Python 3.11, Django 5.2.20, SQLite, not the pinned Django 6 environment). No PostgreSQL concurrency test. Type check blocked by incomplete Next and Node declarations; production build, lint, integrated browser login, responsive and accessibility checks not verified. Other related entity editors are not included. No R12 workflow changes.
