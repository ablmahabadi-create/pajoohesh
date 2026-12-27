"use client";

import { useEffect, useState } from "react";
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

export function clearAuthSession() {
  storeRefreshToken(null);
  setAccessToken(null);
}

export async function validateSession() {
  const refresh = readRefreshToken();
  if (!refresh) return null;
  const access = await ensureAccessToken();
  if (!access) {
    clearAuthSession();
    return null;
  }
  try {
    return await api.auth.me();
  } catch {
    clearAuthSession();
    return null;
  }
}

export async function signOut() {
  const refresh = readRefreshToken();
  try {
    if (refresh) {
      await ensureAccessToken();
      await api.auth.logout(refresh);
    }
  } catch {
    // Ignore network/API errors during logout; local session is still cleared.
  } finally {
    clearAuthSession();
  }
}

export async function signOutAll() {
  try {
    await ensureAccessToken();
    await api.auth.logoutAll();
  } catch {
    // Ignore network/API errors during logout; local session is still cleared.
  } finally {
    clearAuthSession();
  }
}

export function useSignedIn() {
  // Start signed out so server and client render the same HTML; resolve after mount.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let active = true;
    void validateSession().then((user) => {
      if (active) setSignedIn(Boolean(user));
    });
    return () => {
      active = false;
    };
  }, []);
  return signedIn;
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Exchange the refresh token for a fresh access token (null on failure).
 * The backend rotates refresh tokens, so concurrent callers on page load must
 * share one request instead of racing with the same token.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  const refresh = readRefreshToken();
  if (!refresh) return Promise.resolve(null);
  refreshInFlight = (async () => {
    try {
      const data = await api.auth.refresh(refresh);
      setAccessToken(data.access);
      if (data.refresh) storeRefreshToken(data.refresh);
      return data.access;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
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
