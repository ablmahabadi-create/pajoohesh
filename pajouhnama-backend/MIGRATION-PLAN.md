# Migration plan

## Database migrations

- Django migrations live in each app's `migrations/` folder.
- Apply with `python manage.py migrate`.
- `python manage.py makemigrations --check` currently reports no pending changes.
- Always back up before applying migrations to real data (see
  `DATABASE-OPERATIONS.md`). Never run destructive reset/drop commands on real
  data without explicit approval.

## Legacy localStorage migration

The previous frontend stored personal data in `localStorage` under
`atlas-data`:

```json
{
  "saved": ["PN-1"],
  "compare": ["PN-2"],
  "recent": ["energy"],
  "viewed": ["PN-1"],
  "watches": [{"name": "...", "query": {"q": "..."}, "event": "new", "period": "daily"}],
  "reminders": {"PN-1": "2027-02-01"},
  "folders": {"Priority": ["PN-1"]},
  "interest": "",
  "name": "",
  "read": ""
}
```

Backend endpoint: `POST /api/v1/me/import/legacy/` with body
`{"data": <atlas-data>, "preview": true|false}` (or the raw object with
`?preview=false`).

Mapping:

- `saved` → `UserOpportunityState.is_saved`
- `compare` → `UserOpportunityState.is_compared`
- `viewed` → `UserOpportunityState.viewed_at`
- `folders` → `Folder` + `FolderItem`
- `reminders` → manual `Reminder`
- `watches` → `SavedSearch` + `AlertRule`
- `recent` → `SearchHistory`

Opportunity identifiers are matched against `internal_id`, `official_id`,
`reference_code`, then `slug`. Unknown identifiers are reported in `errors`
and skipped. Preview mode never writes.

## Versioned JSON import

`POST /api/v1/me/import/` accepts `version: 1`, `preview`, `mode`
(`merge`/`replace`), `confirm_replace`, and sections `notes`, `tasks`,
`saved_searches`, `folders`, `reminders`, `calendar_events`,
`saved_conferences`, `folder_items`. Notes, tasks, reminders and calendar
events may link a `conference`. `folder_items` may reference a folder from
the same payload (resolved after folders are created) or an existing folder
owned by the user; foreign folders are rejected. Replace mode clears all
imported sections including saved conferences and folder items. Imports are
atomic: any invalid row or foreign ID rolls back the whole import.

## Frontend cutover

1. Export or read existing `atlas-data`.
2. Call the legacy import endpoint in preview mode and review `errors`.
3. Re-run with `preview: false`.
4. Verify workspace data through `/api/v1/me/*` endpoints.
5. Clear `localStorage` only after verification.
