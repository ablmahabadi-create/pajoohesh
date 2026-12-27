# BRAND-01 — Gitira rebranding audit

Status: IN PROGRESS (2026-12-27). This is not a complete brand audit.

The official identity is Gitira / گیتیرا, identifier `gitira`, production origin `https://gitira.ir`; frontend constants are in `src/lib/brand.ts`. The homepage uses the configured origin in production unless `NEXT_PUBLIC_SITE_URL` overrides it, and retains the request origin in development.

The initial targeted case-insensitive search found references in runtime source, documentation, QA, configuration, generated schema and technical identifiers. The search did not cover every Unicode variant or binary asset; reliable before/after totals are NOT VERIFIED. Runtime display strings, admin headings, API description, email subjects and download names have been updated. Existing storage keys, calendar event UIDs, database defaults, backend directory and configured sender address remain for compatibility or require infrastructure verification. Historical QA and documentation still contain legacy references. No database content or infrastructure was changed.

Validation: TypeScript typecheck passed; Django system check and migration consistency check passed; 216 Django tests passed on SQLite. Production build passed, although the header/footer centralization was edited while it was running and requires a fresh build. Comprehensive browser, visual, metadata, binary asset, database and infrastructure audits are NOT VERIFIED. The frontend brand source is only partially adopted. No claim is made about production DNS, mail or deployment.

Remaining work: complete full inventory and semantic review, consolidate branding, review metadata and assets, audit persistent content read-only, assess safe compatibility migrations, update active documentation, run production build and multilingual browser/visual regression, and record evidence. Existing local untracked files and virtual environment must be preserved.
