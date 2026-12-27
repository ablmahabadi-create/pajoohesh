
/**
 * Self-contained admin session module.
 * Stores access token ONLY in module memory (no localStorage/sessionStorage/cookies).
 * Reload requires login again.
 */

interface TokenStore {
  access: string | null;
  refresh: string | null;
}

const tokenStore: TokenStore = {
  access: null,
  refresh: null,
};

export function setTokens(access: string, refresh?: string) {
  tokenStore.access = access;
  if (refresh !== undefined) tokenStore.refresh = refresh;
}

export function getAccessToken(): string | null {
  return tokenStore.access;
}

export function clearTokens() {
  tokenStore.access = null;
  tokenStore.refresh = null;
}

export function isAuthenticated(): boolean {
  return !!tokenStore.access;
}

export async function adminFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  // Same-origin by default: next.config.ts rewrites /api/v1/* to the backend,
  // so admin calls work from any host without CORS.
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api/v1";
  const url = endpoint.startsWith("http") ? endpoint : `${base}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  
  const headers = new Headers(options.headers || {});
  if (tokenStore.access) {
    headers.set("Authorization", `Bearer ${tokenStore.access}`);
  }
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });
    return res;
  } catch (error) {
    // Network error handling could be added here or thrown
    throw error;
  }
}

export async function verifySession(): Promise<boolean> {
  if (!isAuthenticated()) return false;
  try {
    const res = await adminFetch("/auth/me/");
    if (res.status === 401) {
      clearTokens();
      return false;
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function checkAdminAccess(): Promise<{ allowed: boolean; status?: number }> {
  if (!isAuthenticated()) return { allowed: false, status: 401 };
  try {
    const res = await adminFetch("/admin/users/?page_size=1");
    if (res.status === 403) return { allowed: false, status: 403 };
    if (res.status === 401) {
      clearTokens();
      return { allowed: false, status: 401 };
    }
    return { allowed: res.ok };
  } catch {
    return { allowed: false };
  }
}

export const ALLOWED_ROLES = [
  "Super Admin",
  "Admin",
  "Editor",
  "Reviewer",
  "Source Manager",
  "Support"
];
