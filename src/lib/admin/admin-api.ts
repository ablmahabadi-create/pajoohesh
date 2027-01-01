"use client";

import { adminFetch } from "@/lib/admin-session";

/** DRF list envelope used by every admin endpoint. */
export type Page<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type ManagedUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  roles: string[];
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  email_verified: boolean;
  date_joined: string | null;
  last_login: string | null;
};

export type UserDraft = {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  roles: string[];
  password: string;
};

export type BulkItem = {
  id: number;
  status: "eligible" | "updated" | "unchanged" | "forbidden" | "not_found" | "error" | "conflict";
};

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

/** Flattens the DRF error envelope into one readable sentence per field. */
export function fieldErrors(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (input: unknown, prefix: string) => {
    if (typeof input === "string") {
      out[prefix || "_"] = input;
      return;
    }
    if (Array.isArray(input)) {
      const text = input.map((item) => (typeof item === "string" ? item : JSON.stringify(item))).join(" ");
      if (text) out[prefix || "_"] = text;
      return;
    }
    if (input && typeof input === "object") {
      for (const [key, item] of Object.entries(input as Record<string, unknown>)) walk(item, prefix ? `${prefix}.${key}` : key);
    }
  };
  walk(value, "");
  return out;
}

function describe(status: number, en: boolean): string {
  if (status === 401) return en ? "Session expired; sign in again." : "نشست منقضی شده است؛ دوباره وارد شوید.";
  if (status === 403) return en ? "You do not have permission for this action." : "اجازهٔ انجام این کار را ندارید.";
  if (status === 404) return en ? "Record not found." : "رکورد پیدا نشد.";
  if (status === 409) return en ? "The record changed since it was loaded. Reload and try again." : "رکورد از زمان بارگذاری تغییر کرده است؛ بازخوانی و دوباره تلاش کنید.";
  if (status >= 500) return en ? "Server error; try again shortly." : "خطای سرور؛ کمی بعد دوباره تلاش کنید.";
  return en ? "The request was rejected." : "درخواست پذیرفته نشد.";
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; en?: boolean; signal?: AbortSignal } = {},
): Promise<T> {
  const { method = "GET", body, en = false, signal } = options;
  const response = await adminFetch(path, {
    method,
    signal,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(describe(response.status, en), response.status, data);
  return data as T;
}

/* ------------------------------ users ------------------------------ */

export function listUsers(
  query: { page: number; pageSize: number; role?: string; status?: string; ordering?: string },
  en: boolean,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(query.page), page_size: String(query.pageSize) });
  if (query.role) params.set("groups__name", query.role);
  if (query.status) params.set("is_active", query.status);
  params.set("ordering", query.ordering || "id");
  return apiRequest<Page<ManagedUser>>(`/admin/users/?${params}`, { en, signal });
}

export function getUser(id: string | number, en: boolean, signal?: AbortSignal) {
  return apiRequest<ManagedUser>(`/admin/users/${encodeURIComponent(id)}/`, { en, signal });
}

export function createUser(draft: UserDraft, en: boolean) {
  return apiRequest<{ id: number }>("/admin/users/", { method: "POST", body: draft, en });
}

export function updateUser(id: string | number, body: Partial<Pick<ManagedUser, "first_name" | "last_name" | "email">>, en: boolean) {
  return apiRequest<ManagedUser>(`/admin/users/${encodeURIComponent(id)}/`, { method: "PATCH", body, en });
}

export function setUserActive(id: string | number, active: boolean, en: boolean) {
  return apiRequest<ManagedUser>(`/admin/users/${encodeURIComponent(id)}/${active ? "activate" : "deactivate"}/`, {
    method: "POST",
    en,
  });
}

export type AssignableRole = {
  id: number;
  name: string;
  system: boolean;
  protected: boolean;
  editable: boolean;
  can_grant: boolean;
  can_revoke: boolean;
  assignment_id: number | null;
};

export type AssignableRoles = {
  roles: AssignableRole[];
  current_roles: string[];
  can_manage: boolean;
};

export function getAssignableRoles(id?: string | number, en = false, signal?: AbortSignal) {
  const suffix = id === undefined ? "" : `/${encodeURIComponent(id)}`;
  return apiRequest<AssignableRoles>(`/admin/users${suffix}/assignable-roles/`, { en, signal });
}

export function changeUserRole(
  id: string | number,
  roleId: number,
  operation: "assign" | "revoke",
  en: boolean,
) {
  return apiRequest<{ operation: string; assignment_id: number | null; role_id: number; version: number }>(
    `/admin/users/${encodeURIComponent(id)}/role-assignments/`,
    { method: "POST", body: { role_id: roleId, operation }, en },
  );
}

export function bulkStatus(ids: number[], action: "activate" | "deactivate", preview: boolean, en: boolean) {
  return apiRequest<{ results: BulkItem[] }>("/admin/users/bulk-status/", {
    method: "POST",
    body: { ids, action, preview },
    en,
  });
}

/* ------------------------------ roles ------------------------------ */

export type ManagedRole = {
  id: number;
  name: string;
  display_name: string | null;
  system: boolean;
  member_count: number;
  description: string | null;
  effective_roles: string[];
  version: number | null;
  created_at: string | null;
  updated_at: string | null;
};

export type RoleCapabilities = {
  editable: boolean;
  update: boolean;
  delete: boolean;
  duplicate: boolean;
  assign: boolean;
  remove: boolean;
  manage_permissions: boolean;
  can_create: boolean;
  can_view: boolean;
  can_edit: boolean;
  can_duplicate: boolean;
  can_delete: boolean;
  can_view_members: boolean;
  can_assign_members: boolean;
  can_remove_members: boolean;
  can_view_permissions: boolean;
  can_manage_permissions: boolean;
  is_system: boolean;
  is_protected: boolean;
  restriction_reasons: string[];
};

export type PermissionCatalogItem = {
  id: number;
  codename: string;
  name: string;
  resource: string;
  action: string;
  delegable: boolean;
};

export type RoleMember = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
};

export function listRoles(query: { page: number; search?: string }, en: boolean, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(query.page) });
  if (query.search) params.set("search", query.search);
  return apiRequest<Page<ManagedRole>>(`/admin/roles/?${params}`, { en, signal });
}

export function getRole(id: string | number, en: boolean, signal?: AbortSignal) {
  return apiRequest<ManagedRole>(`/admin/roles/${encodeURIComponent(id)}/`, { en, signal });
}

export function createRole(body: { name: string; display_name?: string; description: string }, en: boolean) {
  return apiRequest<{ id: number; name: string; version: number }>("/admin/roles/", { method: "POST", body, en });
}

export function updateRole(
  id: string | number,
  body: { name?: string; description?: string; version: number },
  en: boolean,
) {
  return apiRequest<{ id: number; name: string; version: number }>(`/admin/roles/${encodeURIComponent(id)}/`, {
    method: "PATCH",
    body,
    en,
  });
}

export function deleteRole(id: string | number, version: number, en: boolean) {
  return apiRequest<null>(`/admin/roles/${encodeURIComponent(id)}/`, { method: "DELETE", body: { version }, en });
}

export function duplicateRole(id: string | number, body: { name: string; version: number }, en: boolean) {
  return apiRequest<{ id: number; name: string }>(`/admin/roles/${encodeURIComponent(id)}/duplicate/`, {
    method: "POST",
    body,
    en,
  });
}

export function getRoleCapabilities(id: string | number, en: boolean, signal?: AbortSignal) {
  return apiRequest<RoleCapabilities>(`/admin/roles/${encodeURIComponent(id)}/capabilities/`, { en, signal });
}

export function getPermissionCatalog(en: boolean, signal?: AbortSignal) {
  return apiRequest<PermissionCatalogItem[]>("/admin/roles/permission-catalog/", { en, signal });
}

export function getRolePermissions(id: string | number, en: boolean, signal?: AbortSignal) {
  return apiRequest<{ version: number; permissions: string[] }>(`/admin/roles/${encodeURIComponent(id)}/permissions/`, {
    en,
    signal,
  });
}

export function setRolePermissions(id: string | number, body: { version: number; permissions: string[] }, en: boolean) {
  return apiRequest<{ version: number; permissions: string[] }>(`/admin/roles/${encodeURIComponent(id)}/permissions/`, {
    method: "PUT",
    body,
    en,
  });
}

export function listRoleMembers(id: string | number, page: number, en: boolean, signal?: AbortSignal) {
  return apiRequest<Page<RoleMember>>(`/admin/roles/${encodeURIComponent(id)}/members/?page=${page}`, { en, signal });
}

export function searchRoleMembers(
  id: string | number,
  body: { search: string; page?: number },
  en: boolean,
) {
  return apiRequest<Page<RoleMember>>(`/admin/roles/${encodeURIComponent(id)}/members-search/?page=${body.page ?? 1}`, {
    method: "POST",
    body: { search: body.search },
    en,
  });
}

export function searchEligibleMembers(
  id: string | number,
  body: { search: string; page?: number },
  en: boolean,
) {
  return apiRequest<Page<RoleMember>>(`/admin/roles/${encodeURIComponent(id)}/eligible-members/?page=${body.page ?? 1}`, {
    method: "POST",
    body: { search: body.search },
    en,
  });
}

export function changeMembership(
  id: string | number,
  body: { user_id: number; operation: "assign" | "revoke"; version: number },
  en: boolean,
) {
  return apiRequest<{ operation: string; version: number }>(`/admin/roles/${encodeURIComponent(id)}/membership/`, {
    method: "POST",
    body,
    en,
  });
}

export function getEffectiveRolePermissions(en: boolean, signal?: AbortSignal) {
  return apiRequest<{ permissions: string[] }>("/admin/roles/effective/", { en, signal });
}

/* ---------------------------- analytics ---------------------------- */

export type Analytics = {
    counts: {
      users: number;
      active_users: number;
      opportunities: number;
      conferences: number;
      research_needs: number;
      organizations: number;
      audit_logs: number;
    };
    users: { total: number; active: number };
    content: { opportunities: number; conferences: number; research_needs: number; organizations: number };
    audit: { total: number };
    roles: {
      groups: number;
      total_assignments: number;
      distribution: { name: string; count: number }[];
    };
    signups: {
      series: { date: string; count: number }[];
      current: number;
      previous: number;
      change_percent: number | null;
      timezone: string;
      current_days: number;
      previous_days: number;
    };
    needs_review: {
      count: number;
      items: { id: string; tracking_id: string; title: string; status: string; kind: string; updated_at: string }[];
      as_of: string;
    };
    metadata: {
      generated_at: string;
      roles_basis: string;
      signups_basis: string;
      needs_review_basis: string;
    };
  };

export function getAnalytics(en: boolean, signal?: AbortSignal) {
  return apiRequest<Analytics>("/admin/dashboard/analytics/", { en, signal });
}
