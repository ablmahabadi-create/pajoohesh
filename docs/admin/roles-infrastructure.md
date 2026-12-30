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
| GET `/{id}/capabilities/` | `gitira_view_role` | Role-level operation flags; target-specific membership checks apply on submission. |
| POST `/` | `gitira_create_role` | `{"name":"..."}`; creates an empty custom role, returns ID and version 1. |
| PATCH `/{id}/` | `gitira_update_role` | `{"name":"...","version":1}`; preserves members and permissions. |
| POST `/{id}/duplicate/` | `gitira_duplicate_role` | `{"name":"...","version":1}`; copies only delegable permissions, never members. |
| DELETE `/{id}/` | `gitira_delete_role` | JSON `{"version":1}`; refuses roles with members. |
| POST `/{id}/membership/` | `gitira_assign_role` or `gitira_remove_role`, plus existing admin role | `{"user_id":1,"operation":"assign","version":1}`; operation is `assign` or `revoke`. Version is optional for 08-B compatibility; new clients should always send it. |
| GET `/{id}/permissions/` | `gitira_view_role_permissions` | Managed codenames and current version. |
| PUT `/{id}/permissions/` | `gitira_manage_role_permissions` | `{"version":1,"permissions":["gitira_list_roles"]}`; replaces only caller-delegable catalog permissions. |

Invalid inputs and duplicate membership return 400; missing authentication 401; unauthorized actions or protected roles 403; absent records 404; stale supplied versions 409. Reload after 409. Mutation audit records identify the actor, action and target; permission changes record before and after codenames. Audit failure rolls back the mutation.

The management catalog comprises `gitira_create_role`, `gitira_update_role`, `gitira_delete_role`, `gitira_duplicate_role`, `gitira_assign_role`, `gitira_remove_role`, `gitira_view_role_catalog`, `gitira_manage_role_permissions`, and `gitira_view_role_permissions`; existing read permissions are `gitira_list_roles`, `gitira_view_role`, and `gitira_view_role_members`. Non-superusers may delegate only the existing three read permissions they hold; management capabilities are never delegated by them. Other permissions are not exposed as editable catalog entries.

| Capability | Status |
| --- | --- |
| Read, create, rename, duplicate, delete, membership, catalog, managed permissions | Implemented and tested on isolated SQLite |
| JWT grant and revoke on the same token, audit rollback, protected role and stale version | Tested on isolated SQLite |
| Member search and eligible-user search | Not implemented; existing user administration remains separately protected |
| Role description, creator and creation timestamp | Not implemented; historical values cannot be inferred |
| Concurrent transactions and race conditions on PostgreSQL | Not tested; SQLite does not validate row locks |
| Version enforcement for legacy membership clients | Optional for compatibility; stale legacy requests cannot be detected |
| Frontend editor, scoped delegation beyond role read permissions | Not implemented in 08-C |

The current working configuration disables global REST framework authentication, pagination and exception settings. Role endpoints explicitly configure existing JWT/session authentication and standard pagination; other endpoints retain their current configuration. No global setting was changed here.
