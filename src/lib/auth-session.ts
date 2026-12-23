"use client";

import { api, getAccessToken, setAccessToken, setRefreshHandler } from "@/lib/api";

/**
 * Client-side auth session glue for signed-in features (saved searches,
 * saved opportunities, eligibility prefill).
 *
 * The refresh token lives in sessionStorage under `pajouhnama-refresh` — the
 * same key SiteShell and the workspace gate already read to detect a session.
 * The access token stays in module memory (never written to storage) and is
 * restored from the refresh token on page load.
 */

const REFRESH_KEY = "pajouhnama-refresh";

export function readRefreshToken(): string | null {
  try {
    return sessionStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function storeRefreshToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(REFRESH_KEY, token);
    else sessionStorage.removeItem(REFRESH_KEY);
  } catch {
    // Storage unavailable; the session simply won't survive reloads.
  }
}

/** Exchange the refresh token for a fresh access token (null on failure). */
export async function refreshAccessToken(): Promise<string | null> {
  const refresh = readRefreshToken();
  if (!refresh) return null;
  try {
    const data = await api.auth.refresh(refresh);
    setAccessToken(data.access);
    if (data.refresh) storeRefreshToken(data.refresh);
    return data.access;
  } catch {
    return null;
  }
}

/** Return a usable access token, refreshing from the stored refresh token when needed. */
export async function ensureAccessToken(): Promise<string | null> {
  const existing = getAccessToken();
  if (existing) return existing;
  return refreshAccessToken();
}

let registered = false;

/** Register the api.ts refresh handler and restore the access token once. */
export function initAuthSession() {
  if (registered) return;
  registered = true;
  setRefreshHandler(async () => {
    if (!readRefreshToken()) return null;
    const fresh = await refreshAccessToken();
    return fresh ?? getAccessToken();
  });
  if (!getAccessToken() && readRefreshToken()) void refreshAccessToken();
}
