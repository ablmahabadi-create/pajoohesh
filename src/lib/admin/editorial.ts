"use client";

import { adminFetch } from "@/lib/admin-session";

/**
 * Typed client for the Gitira editorial endpoints.
 *
 * The contract is the one the existing admin panel already used:
 * `GET /editorial/{resource}/form-fields/`, `GET .../{id}/edit-data/`,
 * `GET .../{id}/revisions/`, mutating writes with `If-Match: "<version>"`.
 * Nothing here invents an endpoint or a field.
 */

export type EditorialRow = Record<string, unknown> & {
  id: string | number;
  version?: number;
  status?: string;
  publication_status?: string;
  review_status?: string;
  [key: string]: unknown;
};

export type EditorialField = {
  name: string;
  label: string;
  kind: "text" | "long" | "json" | "date" | "iso" | "id" | string;
  nullable: boolean;
  required: boolean;
  choices?: [string | number | boolean, string][];
};

export type EditorialList<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export class EditorialError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "EditorialError";
    this.status = status;
  }
}

type ServerError = {
  error?: { details?: unknown; message?: string };
  detail?: string;
};

function describe(status: number, data: unknown, en: boolean): string {
  const server = data as ServerError | null;
  if (status === 401) return en ? "Session expired; sign in again." : "نشست منقضی شده است؛ دوباره وارد شوید.";
  if (status === 403) return en ? "You do not have permission to do this." : "شما اجازهٔ انجام این کار را ندارید.";
  if (status === 404) return en ? "Record not found." : "رکورد پیدا نشد.";
  if (status === 409)
    return en
      ? "This record changed since it was loaded. Copy your changes, reload, then save again."
      : "این رکورد از زمان بارگذاری تغییر کرده است. تغییرات را کپی کنید، صفحه را بازخوانی و دوباره ذخیره کنید.";
  if (status >= 500) return en ? "Server error; try again shortly." : "خطای سرور؛ کمی بعد دوباره تلاش کنید.";
  const details = server?.error?.details ?? server?.error?.message ?? server?.detail ?? data;
  const body = typeof details === "string" ? details : JSON.stringify(details ?? "", null, 2);
  return `${status} — ${en ? "The data was rejected:" : "داده‌ها پذیرفته نشد:"}\n${body}`;
}

export async function editorialRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; version?: number; en?: boolean } = {},
): Promise<T> {
  const { method = "GET", body, version, en = false } = options;
  const response = await adminFetch(`/editorial/${path}`, {
    method,
    headers: version == null ? undefined : { "If-Match": `"${version}"` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new EditorialError(describe(response.status, data, en), response.status);
  return data as T;
}

export function fetchFormFields(resource: string, en: boolean) {
  return editorialRequest<EditorialField[]>(`${resource}/form-fields/`, { en });
}

export function fetchEditData(resource: string, id: string | number, en: boolean) {
  return editorialRequest<EditorialRow>(`${resource}/${id}/edit-data/`, { en });
}

export function fetchRevisions(resource: string, id: string | number, en: boolean) {
  return editorialRequest<EditorialRow[]>(`${resource}/${id}/revisions/`, { en });
}

export function fetchList(
  resource: string,
  query: Record<string, string | number | undefined>,
  en: boolean,
) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const suffix = params.toString();
  return editorialRequest<EditorialList<EditorialRow>>(`${resource}/${suffix ? `?${suffix}` : ""}`, { en });
}

export function recordTitle(row: EditorialRow | undefined): string {
  if (!row) return "";
  const value =
    row.original_title ?? row.title_fa ?? row.title_en ?? row.title ?? row.name ?? row.index_name ?? row.tracking_id ?? row.id;
  return String(value ?? "");
}

/** Values the form should show for one field, with dates split for `input[type=date]`. */
export function fieldValue(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object") {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return "";
    }
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

/** Only the fields the operator actually edited are sent, exactly like before. */
export function buildPayload(fields: EditorialField[], current: EditorialRow, values: Record<string, string>) {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const next = values[field.name] ?? "";
    if (next === fieldValue(current[field.name])) continue;
    if (!next && field.nullable) {
      payload[field.name] = null;
      continue;
    }
    if (field.kind === "json") {
      try {
        payload[field.name] = next ? JSON.parse(next) : null;
      } catch {
        throw new Error(`JSON:${field.name}`);
      }
      continue;
    }
    const choice = field.choices?.find(([key]) => String(key) === next);
    payload[field.name] = choice ? choice[0] : next;
  }
  return payload;
}
