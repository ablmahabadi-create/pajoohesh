# API contracts

All endpoints are versioned under `/api/v1/`. The full machine-readable
contract is generated at `/api/schema/` (OpenAPI 3) and browsable at
`/api/docs/` (Swagger UI). Schema generation currently reports 0 errors and
0 warnings.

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
| GET | `/me/export/?output=json\|csv\|ics` | JSON, CSV ZIP, or ICS export |
| POST | `/me/import/` | Versioned import (`version`, `preview`, `mode`, `confirm_replace`) |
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
