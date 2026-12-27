# API contracts

All endpoints are versioned under `/api/v1/`. The full machine-readable
contract is generated at `/api/schema/` (OpenAPI 3) and browsable at
`/api/docs/` (Swagger UI). Schema generation currently reports 0 errors and
3 non-blocking warnings (enum naming collision for `event_type`/`status`, and an untyped serializer method hint).

## Conventions

- **Auth**: JWT Bearer (`Authorization: Bearer <access>`). Access tokens are
  short-lived; refresh tokens rotate and can be blacklisted on logout.
- **Pagination**: `count`, `next`, `previous`, `results` (DRF `PageNumberPagination`).
- **Filtering/sorting**: only allowlisted fields are accepted
  (`OpportunityViewSet.ordering_fields`).
- **Errors**: unified envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The submitted data is invalid.",
    "details": {},
    "request_id": "..."
  }
}
```

- **Rate limiting**: anonymous/user global throttles plus scoped `auth`
  (login/register/password reset) and `submission` throttles.

## Public

| Method | Path | Notes |
|---|---|---|
| GET | `/opportunities/` | Published only; filters, search, ordering |
| GET | `/opportunities/{id}/` | Published detail |
| GET | `/opportunities-facets/` | Facet counts for current filters |
| GET | `/needs/` | Published research needs |
| GET | `/needs/{id}/` | Published need detail |
| GET | `/programs/` | Published programs |
| GET | `/programs/{id}/` | Program detail |
| GET | `/funded-projects/` | Funded projects |
| GET | `/organizations/` | Organizations |
| GET | `/countries/` | Countries |
| GET | `/disciplines/` | Disciplines |
| GET | `/sources/` | Public sources |
| GET | `/search/` | Bilingual search (`q`, `mode`, `title_only`, `expand`, filters) |
| GET | `/search/suggestions/` | Glossary + opportunity suggestions |
| GET | `/search/facets/` | Facets for search results |
| POST | `/eligibility/check/` | `{opportunity_id, user_context}` → compatibility result |
| GET | `/health/` (root) | Health check |

## Authentication

| Method | Path |
|---|---|
| POST | `/auth/register/` |
| POST | `/auth/login/` |
| POST | `/auth/logout/` |
| POST | `/auth/logout-all/` |
| POST | `/auth/refresh/` |
| GET | `/auth/sessions/` |
| DELETE | `/auth/sessions/{jti}/` |
| POST | `/auth/change-password/` |
| POST | `/auth/delete-account/` |
| GET/POST | `/auth/verify-email/` |
| POST | `/auth/verify-email/resend/` |
| POST | `/auth/otp/request/` |
| POST | `/auth/otp/verify/` |
| POST | `/auth/password-reset/` |
| POST | `/auth/password-reset/confirm/` |
| GET | `/auth/me/` |

Admin user management (`IsAdminRole`): `GET /admin/users/`,
`GET/PATCH /admin/users/{id}/`, `POST /admin/users/{id}/activate/`,
`POST /admin/users/{id}/deactivate/`, `POST /admin/users/{id}/roles/`
(`{"roles": [...]}`). Only a Super Admin can grant `Admin` or `Super Admin`.

OTP authentication (email or SMS):

- `POST /auth/otp/request/` — `{"channel": "email"|"sms", "purpose":
  "login"|"verify_email"|"verify_phone", "identifier": "<email or phone>"}`.
  Returns `200` with expiry/cooldown metadata; `429` during resend cooldown.
- `POST /auth/otp/verify/` — `{"channel", "purpose", "identifier", "code"}`.
  For `purpose=login` returns JWT `access`/`refresh` and `user`; for
  `verify_email`/`verify_phone` marks the profile verified.
- Codes are 6 digits, hashed at rest, expire after `OTP_TTL_SECONDS` (default
  300), allow `OTP_MAX_ATTEMPTS` (default 5) tries, and are single-use.

## Personal workspace (auth required)

CRUD via routers: `/me/saved-opportunities/`, `/me/folders/`,
`/me/folder-items/`, `/me/notes/`, `/me/tasks/`, `/me/reminders/`,
`/me/saved-searches/`, `/me/alert-rules/`, `/me/watchlists/`,
`/me/comparisons/`, `/me/recommendation-feedback/`, `/me/notifications/`,
`/me/history/`, `/me/calendar/`. All querysets are scoped to the requesting
user.

Additional endpoints:

| Method | Path | Notes |
|---|---|---|
| GET/PATCH | `/me/profile/` | Profile |
| GET/PATCH | `/me/preferences/` | Preferences |
| GET | `/me/calendar/export/` | ICS download |
| GET | `/me/export/?output=json\|csv\|ics` | JSON, CSV ZIP, or ICS export; JSON/CSV include `saved_conferences` and conference links on folder items, notes, tasks, reminders and calendar events |
| POST | `/me/import/` | Versioned import (`version`, `preview`, `mode`, `confirm_replace`) for `notes`, `tasks`, `saved_searches`, `folders`, `reminders`, `calendar_events`, `saved_conferences`, `folder_items`; conference links accepted on notes/tasks/reminders/calendar events; preview never writes; foreign IDs or folders roll back |
| POST | `/me/import/legacy/` | Legacy `atlas-data` localStorage migration |
| POST | `/me/data-deletion/` | Records a deletion request (202) |

## Submissions

| Method | Path |
|---|---|
| POST | `/submissions/opportunity-suggestions/` |
| GET | `/submissions/{tracking_id}/` |
| POST | `/corrections/` |
| GET | `/corrections/{tracking_id}/` |
| POST | `/contact/` |

Tracking endpoints return only status fields (no internal review notes).

## Editorial (role required)

- `/editorial/opportunities/` (Editor/Admin): list, create, update, review,
  publish, suspend, cancel, archive. Updates accept `If-Match` or body
  `version`; a stale version returns HTTP 409 `CONFLICT`.
- `/editorial/opportunities/{id}/revisions/` (Editor/Admin): GET list, POST
  create a draft revision (`{"payload": {...}}`). Published records are changed
  only through revisions.
- `/editorial/opportunities/{id}/revisions/{revision_id}/review/`
  (Reviewer/Editor/Admin): POST `review_status` = `approved` | `rejected`.
- `/editorial/opportunities/{id}/revisions/{revision_id}/publish/`
  (Editor/Admin): POST applies an approved revision, bumps `version`, writes a
  `ChangeEvent`; stale `base_version` returns HTTP 409.
- `/editorial/import/opportunities/` (Editor/Admin): POST batch import
  (`dataset`, `format` = `json`|`csv`, `content` or `rows`, `preview`).
  Preview writes nothing; apply is atomic and records an `ImportBatch`.
- `/editorial/import/batches/` (Editor/Admin): GET recent import batches.
- `/editorial/import/batches/{batch_id}/rollback/` (Editor/Admin): POST
  deletes created records and restores updated snapshots.
- `/editorial/submissions/` (Reviewer/Editor/Admin): list, approve, reject.
- `/editorial/corrections/` (Reviewer/Editor/Admin): list, resolve.
- `/editorial/sources/` (Source Manager/Admin): list, create, update.
- `/editorial/audit-logs/` (Admin).

All sensitive editorial actions write an `AuditLog` entry.


## Conferences (R08)

Public (AllowAny, published records only — drafts, pending, rejected, withdrawn and archived records return 404):

| Method | Path | Notes |
|---|---|---|
| GET | `/conferences/` | List published conferences. Filters: `collection` (`all` \| `national` \| `international` \| `open_paper` \| `closing_soon` \| `upcoming` \| `archive`), `scope`, `attendance_mode` (`in_person` \| `online` \| `hybrid`), `event_type`, `country` (ISO code), `discipline` (id), `organization` (id, organizer or sponsor), `index`, `verified_index` (bool), `accepting=papers`, `is_extended`, `start_after`/`start_before`, `deadline_after`/`deadline_before`. Search: `search`. Ordering allowlist: `start_date`, `end_date`, `paper_deadline`, `abstract_deadline`, `registration_deadline`, `created_at`, `published_at`, `title_en`, `title_fa`, `acronym`. Pagination: standard. Response includes `facets` (`scope`, `attendance_mode`, `event_type`, `country`, `discipline`, `index`). |
| GET | `/conferences/{id}/` | Detail with `timeline`, `indexings` (each `is_verified`), `deadline_extensions`, organizers/sponsors/sources detail. Also exposes independent derived statuses: `paper_acceptance_status`, `registration_status`, `event_status`. |
| GET | `/conferences/facets/` | `{count, facets}` for the same filters. |
| GET | `/conferences/calendar/?month=YYYY-MM` or `?start=ISO&end=ISO` | Calendar entries for published conferences: `conference_id`, `acronym`, `title_fa`, `title_en`, `kind` (date field name), `label`, `date`, `url`. Invalid month/date returns 400. |
| GET | `/conferences/{id}/ics/` | `text/calendar` download with all deadline/event entries. |

Editorial (Editor/Reviewer/Admin roles; all actions write `AuditLog`):

- `/editorial/conferences/` (Editor/Admin): list, create draft, update. Published records cannot be edited directly (`400`); `If-Match` or body `version` mismatch returns `409 CONFLICT`; updates clear review state.
- `/editorial/conferences/{id}/review/` (Reviewer/Editor/Admin): POST `review_status` = `reviewed` \| `approved` \| `rejected` \| `needs_revision`, optional `review_notes`.
- `/editorial/conferences/{id}/publish/` (Editor/Admin): requires a completed review (`review_status` reviewed/approved with `last_reviewed_at`); sets `publication_status=published` and `published_at`.
- `/editorial/conferences/{id}/archive/` (Editor/Admin): sets `publication_status=archived` (hidden from public API).
- `/editorial/conferences/{id}/extend-deadline/` (Editor/Admin): POST `field_name` (one of `acceptance_start`, `abstract_deadline`, `paper_deadline`, `result_announcement`, `final_version_deadline`, `early_registration_deadline`, `registration_deadline`), `new_value` (timezone-aware ISO-8601, must be later than current; future when empty), `reason`. Creates `ConferenceDeadlineExtension`; paper-related extensions set `is_extended=true`; bumps `version`.
- `/editorial/conferences/{id}/revisions/` (Editor/Admin): GET list, POST `{payload}` draft revision (read-only/unknown fields rejected).
- `/editorial/conferences/{id}/revisions/{revision_id}/review/` (Reviewer/Editor/Admin): POST `approved` \| `rejected`.
- `/editorial/conferences/{id}/revisions/{revision_id}/publish/` (Editor/Admin): applies approved revision; stale `base_version` → `409 CONFLICT`.
- `/editorial/conference-indexings/` (Editor/Admin): list/create/update/delete indexing entries. `verification_status` defaults to `organizer_claim`; setting `independently_verified` requires `evidence_url`.
- `/editorial/conference-indexings/{id}/verify/` (Reviewer/Editor/Admin): POST `verification_status`, `evidence_url`, `notes`. Independent verification without evidence returns 400.

Workspace conference connections (authenticated, owner-scoped):

- `/me/saved-conferences/` (R08): list/create/update/delete `UserConferenceState` (`is_saved`, `personal_status`, `personal_notes`, `next_action`, `internal_deadline`, `saved_at`, `personal_tags`, read-only `conference_title*` fields). Create is idempotent per user+conference.
- `conference` (UUID) is accepted alongside existing fields on `/me/folder-items/` (one of `opportunity` or `conference` required), `/me/notes/`, `/me/tasks/`, `/me/calendar/` (new kinds `conference_deadline`, `conference_event`), `/me/reminders/` (not both opportunity and conference on a reminder).
- `POST /corrections/` accepts `conference` (nullable FK) so conference error reports enter the editorial corrections queue.
- Search (`/search/`, `/search/facets/`, `/search/suggestions/`) includes published conferences with `record_type=conference`; `collection_type=conferences` restricts to conferences.


## Submissions R09 additions

- `POST /submissions/record-suggestions/` (AllowAny, throttled `submission`): body `kind` (`research_need` \| `conference` \| `source`), `title` (min 3 chars), `description` (min 10 chars), optional `url`, `details`, `evidence_url` (public http/https URLs only), `submitter_name`, `submitter_email`, and required `consent: true`. Returns `201` with `tracking_id` and `status: "received"`.
- `GET /submissions/record-suggestions/{tracking_id}/` (AllowAny): public status `tracking_id`, `kind`, `title`, `status`, `created_at`; never exposes submitter email or internal review notes. Unknown code → `404`.
- `/editorial/record-suggestions/` (Reviewer/Editor/Admin): list, retrieve, `POST {id}/approve/`, `POST {id}/reject/` with optional `reason` (stored in `review_notes`).
- Existing endpoints reused by R09 forms: `POST /submissions/opportunity-suggestions/` + `GET /submissions/{tracking_id}/`, `POST /corrections/` + `GET /corrections/{tracking_id}/`, `POST /contact/`.
