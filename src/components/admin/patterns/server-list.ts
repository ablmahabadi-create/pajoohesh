"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-session";

/** DRF paginated list envelope already used by every Gitira admin endpoint. */
export type ServerList<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type ServerListState = "idle" | "loading" | "ready" | "denied" | "error" | "expired";

export type ServerListQuery = Record<string, string | number | boolean | null | undefined>;

export type ServerListResult<T> = {
  state: ServerListState;
  data?: ServerList<T>;
  totalPages: number;
  retry: () => void;
};

function isServerList(value: unknown): value is ServerList<unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    Array.isArray((value as ServerList<unknown>).results) &&
    typeof (value as ServerList<unknown>).count === "number"
  );
}

/**
 * Server-side list loader for DRF endpoints.
 *
 * The request contract matches the existing pages: `page` (1-based),
 * `page_size`, plus any extra filter/ordering parameters. Results are keyed by
 * the exact request so a slower response can never overwrite a newer one, and
 * the loading state is derived instead of being set inside the effect.
 */
export function useServerList<T>({
  endpoint,
  params,
  page,
  pageSize,
  enabled = true,
  refreshKey = 0,
  delay = 0,
}: {
  endpoint: string;
  params?: ServerListQuery;
  page: number;
  pageSize: number;
  enabled?: boolean;
  refreshKey?: number;
  delay?: number;
}): ServerListResult<T> {
  const query = useMemo(() => {
    const search = new URLSearchParams();
    search.set("page", String(page));
    search.set("page_size", String(pageSize));
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value === undefined || value === null || value === "") continue;
      search.set(key, String(value));
    }
    return search.toString();
  }, [page, pageSize, params]);

  const key = `${endpoint}?${query}#${refreshKey}`;
  const [result, setResult] = useState<{ key: string; data?: ServerList<T>; error?: number }>();
  const [attempt, setAttempt] = useState(0);
  const sequence = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const current = ++sequence.current;

    const load = () => {
      adminFetch(`${endpoint}?${query}`, { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw response.status;
          const value: unknown = await response.json();
          if (!isServerList(value)) throw new Error("Invalid response");
          if (controller.signal.aborted || current !== sequence.current) return;
          setResult({ key, data: value as ServerList<T> });
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted || current !== sequence.current) return;
          setResult({ key, error: typeof reason === "number" ? reason : 500 });
        });
    };

    const timer = delay > 0 ? window.setTimeout(load, delay) : undefined;
    if (timer === undefined) load();
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      controller.abort();
    };
  }, [endpoint, query, key, enabled, attempt, delay]);

  const current = result?.key === key ? result : undefined;
  const data = current?.data;
  const error = current?.error;
  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / pageSize));

  let state: ServerListState;
  if (!enabled) state = "idle";
  else if (!current) state = "loading";
  else if (error === 401) state = "expired";
  else if (error === 403) state = "denied";
  else if (error) state = "error";
  else state = "ready";

  return {
    state,
    data,
    totalPages,
    retry: () => {
      setResult(undefined);
      setAttempt((value) => value + 1);
    },
  };
}
