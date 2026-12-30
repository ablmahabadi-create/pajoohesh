# Role management contract (08-C)

The authoritative role is a Django `auth.Group`. Existing group-name policy for user administration and editorial workflows remains unchanged. Migrations `0006_role_authorization` and `0007_role_management_permissions` create role metadata and permissions; 0007 grants none of its new permissions to existing accounts. Apply migrations only in an authorized environment. Neither migration has been applied to an operational database as part of this work.

Endpoints are under `/api/v1/admin/roles/`. They require an active authenticated user and the stated `auth.` permission; Django superusers retain the normal permission bypass. Mutations and audit events share a transaction. System groups, unmanaged groups, and the caller's own groups cannot be edited. A non-superuser can manage only roles whose existing permissions and members are within their authority. Membership mutations also require the existing admin role and reject the caller, staff, superusers and privileged admin targets.

| Method and endpoint | Permission | Request and result |
| --- | --- | --- |
| GET `/` | `gitira_list_roles` | Paginated roles; `search` filters names. Results include actual `member_count`, `system`, `effective_roles`, and `version`. |
| GET `/{id}/` | `gitira_view_role` | One role, same fields. |
| GET `/{id}/members/` | `gitira_view_role_members` | Paginated members without email. |
| GET `/effective/` | authenticated | Current user's effective role-management codenames. |
| GET `/permission-catalog/` | `gitira_view_role_catalog` | Entries include `codename`, `name`, `resource`, `action`, and actor-specific `delegable`. |
| GET `/{id}/capabilities/` | `gitira_view_role` | `can_create`, `can_view`, `can_edit`, `can_duplicate`, `can_delete`, `can_view_members`, `can_assign_members`, `can_remove_members`, `can_view_permissions`, `can_manage_permissions`, `is_system`, `is_protected`, `restriction_reasons`; target-specific membership checks apply on submission. |
| POST `/` | `gitira_create_role` | `{"name":"...","description":"..."}`; description optional, maximum 2000 characters; creates empty custom role, returns ID and version 1. |
| PATCH `/{id}/` | `gitira_update_role` | `{"name":"...","description":"...","version":1}`; supply name or description; preserves members and permissions. |
| POST `/{id}/duplicate/` | `gitira_duplicate_role` | `{"name":"...","version":1}`; copies only delegable permissions, never members. |
| DELETE `/{id}/` | `gitira_delete_role` | JSON `{"version":1}`; refuses roles with members. |
| POST `/{id}/membership/` | `gitira_assign_role` or `gitira_remove_role`, plus existing admin role | `{"user_id":1,"operation":"assign","version":1}`; operation is `assign` or `revoke`; version is mandatory. |
| POST `/{id}/members-search/` | `gitira_view_role_members` | `{"search":"..."}`; paginated, stable ID order; searches username and names, never email. Query stays in body. |
| POST `/{id}/eligible-members/` | `gitira_assign_role` plus existing admin role | `{"search":"..."}`; paginated active, nonprivileged nonmembers. Delegated administrators receive a conservative subset. Assignment rechecks authorization. |
| GET `/{id}/permissions/` | `gitira_view_role_permissions` | Managed codenames and current version. |
| PUT `/{id}/permissions/` | `gitira_manage_role_permissions` | `{"version":1,"permissions":["gitira_list_roles"]}`; replaces only caller-delegable catalog permissions. |

Invalid inputs and duplicate membership return 400; missing authentication 401; unauthorized actions or protected roles 403; absent records 404; stale supplied versions 409. Reload after 409. Mutation audit records identify the actor, action and target; permission changes record before and after codenames. Audit failure rolls back the mutation.

The management catalog comprises `gitira_create_role`, `gitira_update_role`, `gitira_delete_role`, `gitira_duplicate_role`, `gitira_assign_role`, `gitira_remove_role`, `gitira_view_role_catalog`, `gitira_manage_role_permissions`, and `gitira_view_role_permissions`; existing read permissions are `gitira_list_roles`, `gitira_view_role`, and `gitira_view_role_members`. Non-superusers may delegate only the existing three read permissions they hold; management capabilities are never delegated by them. Other permissions are not exposed as editable catalog entries.

| Capability | Status |
| --- | --- |
| Read, create, rename, duplicate, delete, membership, catalog, managed permissions | Implemented and tested on isolated SQLite |
| JWT grant and revoke on the same token, audit rollback, protected role and stale version | Tested on isolated SQLite |
| Member search, eligible-user search, metadata | Implemented and tested in isolated SQLite; historical timestamps and actors remain null |
| Concurrent transactions and race conditions on PostgreSQL | Not tested; SQLite does not validate row locks |
| Version enforcement for legacy membership clients | Required: a breaking contract change for old clients. No in-repository frontend membership consumer was found; external consumers are unknown and must be migrated before deployment. |
| Frontend editor, scoped delegation beyond role read permissions | Not implemented in 08-C |

Migration 0008 adds optional description, timestamps and actor references without fabricating historical timestamps; account deletion sets the actor references to null. Rollback of 0007 removes its permission records, including existing matching records if any, so it must be assessed against actual data before use. Concurrent transactions were not verified on PostgreSQL. Hard deletion is restricted to roles without members; models searched in this repository do not declare additional group foreign keys, but external integrations and direct database writes remain unverified.

Phase 08-C.2 restores `/api/v1/` via `config.urls` and `config.api`, together with the project DRF authentication, pagination, exception handler, throttling, token blacklist application and CORS middleware. Development CORS is restricted to explicitly configured origins; production settings are unchanged. Schema and Swagger endpoints are not re-exposed pending a decision on their production visibility. `config.settings.runtime_test` keeps the real root URL and REST settings and replaces only database, email, SMS and task execution settings; `config.settings.role_test` remains a separate component-only setup. The runtime suite exercises the real URL stack with temporary SQLite data and actual JWTs. No operational database or credentials were used.

The role pages use `adminFetch` and paginated role and member responses. Their ordinary read paths are compatible in source; browser integration with a permitted isolated account has not been verified. No in-repository frontend membership caller was found. Existing external consumers are unknown: they must obtain the current role `version`, send it with `assign`/`revoke`, and reload the role after a 409 before retrying. Do not silently retry a stale mutation.

## Previous aggregate failures

The prior 32-test run used the then-current development configuration, where `REST_FRAMEWORK` was disabled. Its three failures were `test_same_jwt_sees_grant_and_revocation` (JWT authentication was not configured), `test_members_are_paginated_and_do_not_expose_email` (no paginator), and `test_anonymous_is_unauthorized` (session authentication returned 403 rather than the expected JWT-first 401). The five errors were `test_admin_can_list_and_read_real_roles` and `test_list_and_search_users` (unpaginated lists instead of objects with `count`/`results`), and `test_create_user_rejects_duplicate_username`, `test_create_user_rejects_unknown_role`, and `test_create_user_rejects_weak_password` (default DRF error format lacked the project's `error.details` wrapper). The role tests are in `accounts/test_role_views.py`; the user tests are in `accounts/test_admin_views.py`. The isolated role endpoints explicitly configure JWT and pagination; the separate test settings restore the historical REST configuration for the user tests without changing deployment settings. This does not prove the state of an independently checked-out historical baseline.

## Security and integration limits

Protected system roles, own-group mutation prevention, privileged target rejection, delegation allowlist, stale-version rejection and atomic audit are implemented and covered by isolated tests. Preservation of unrelated permission records is implemented but not exhaustively tested. Last administrator protection is partial: role API protects system admin groups and targets, but cross-module concurrent administration has not been verified. Tenant isolation is not applicable to this role model; no tenant scope was found. Database race protection is partial until independent-connection PostgreSQL tests succeed. Deletion checks group members including inactive users; no other application foreign key to Group was found, but external dependencies and races from writers outside these endpoints have not been proved absent. The capability endpoint is role-specific and does not guarantee a particular target is eligible. Mandatory membership version is incompatible with old clients; unknown external consumers require migration planning.
