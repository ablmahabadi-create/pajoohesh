"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  api,
  listResults,
  type OpportunityDetail,
} from "@/lib/api";
import { readRefreshToken, validateSession } from "@/lib/auth-session";
import type { AuthUser } from "@/lib/api";

/**
 * R07 workspace client glue: session state, honest async data states and
 * shared helpers for every /me/* page. All requests use the real APIs; no
 * localStorage mock data exists anywhere in the workspace.
 */

export type SessionState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: AuthUser };

/** Resolve the real session once per mount: /auth/me/ with refresh handling. */
export function useSession(): SessionState {
  // Deterministic first render for SSR and hydration; resolve the real session after mount.
  const [state, setState] = useState<SessionState>({ status: "loading" });
  useEffect(() => {
    let active = true;
    async function resolveSession() {
      if (!readRefreshToken()) {
        if (active) setState({ status: "signed-out" });
        return;
      }
      const user = await validateSession();
      if (!active) return;
      setState(user ? { status: "signed-in", user } : { status: "signed-out" });
    }
    void resolveSession();
    return () => {
      active = false;
    };
  }, []);
  return state;
}

export type AsyncState<T> =
  | { phase: "loading" }
  | { phase: "error-unreachable" }
  | { phase: "error"; status: number; message: string }
  | { phase: "ready"; data: T };

const RETRYABLE_STATUS = 0;

/** Map an ApiError to a bilingual, honest message. */
export function errorText(error: unknown, en: boolean): string {
  const status = (error as { status?: number })?.status ?? -1;
  if (status === RETRYABLE_STATUS) {
    return en
      ? "Could not reach the PajouhNama service. Check your connection and retry."
      : "ارتباط با سرویس پژوه‌نما برقرار نشد؛ اتصال خود را بررسی کنید و دوباره تلاش کنید.";
  }
  if (status === 401) {
    return en
      ? "Your session has expired. Sign in again to continue."
      : "نشست شما منقضی شده است؛ برای ادامه دوباره وارد شوید.";
  }
  if (status === 403) {
    return en
      ? "You do not have permission for this action."
      : "اجازه انجام این عملیات را ندارید.";
  }
  if (status === 404) {
    return en
      ? "The requested item no longer exists."
      : "مورد درخواستی دیگر وجود ندارد.";
  }
  const message = (error as { message?: string }).message;
  if (message) return message;
  return en
    ? "The operation could not be completed."
    : "انجام این عملیات ممکن نشد.";
}

/**
 * Fetch workspace data on mount with abort-on-unmount and an explicit refresh
 * handle. Pages render four honest states from the result: loading,
 * service-unreachable, API error and ready.
 */
export function useWorkspaceData<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: unknown[] = [],
): { state: AsyncState<T>; refresh: () => void; reloading: boolean } {
  const [state, setState] = useState<AsyncState<T>>({ phase: "loading" });
  const [tick, setTick] = useState(0);
  const [reloading, setReloading] = useState(false);
  const fetcherRef = useRef(fetcher);

  // Keep the latest fetcher without re-triggering the fetch effect.
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    const controller = new AbortController();
    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ phase: "ready", data });
          setReloading(false);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = (error as { status?: number }).status;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState(
          status === RETRYABLE_STATUS
            ? { phase: "error-unreachable" }
            : {
                phase: "error",
                status: status ?? 500,
                message: errorText(error, false),
              },
        );
        setReloading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const refresh = useCallback(() => {
    setReloading(true);
    setTick((value) => value + 1);
  }, []);
  return { state, refresh, reloading };
}

/** Fetch opportunity details for a list of saved opportunity ids (max 12). */
export async function fetchOpportunityDetails(
  ids: string[],
  signal: AbortSignal,
): Promise<Map<string, OpportunityDetail>> {
  const unique = [...new Set(ids)].slice(0, 12);
  const settled = await Promise.allSettled(
    unique.map((id) => api.opportunities.detail(id)),
  );
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  const map = new Map<string, OpportunityDetail>();
  settled.forEach((result, index) => {
    if (result.status === "fulfilled") map.set(unique[index], result.value);
  });
  return map;
}

/** Trigger a browser download of an authenticated file (ICS calendar export). */
export async function downloadCalendarExport(): Promise<void> {
  const blob = await api.me.calendarExport();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pajouhnama-calendar.ics";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** YYYY-MM-DD of an ISO timestamp in Tehran local time (the platform default). */
export function tehranDayKey(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
}

/** Pick `page_size` values within the backend limit (100). */
export const WS_PAGE_MAX = 100;

/** Results of any paginated or array response, typed. */
export function wsList<T>(data: { results?: T[] } | T[] | null | undefined): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : data.results ?? [];
}
