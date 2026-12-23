"use client";

import { useEffect } from "react";
import { initAuthSession } from "@/lib/auth-session";

/**
 * Mounted once in the [lang] layout: registers the API refresh handler and
 * restores the in-memory access token from sessionStorage on load so
 * signed-in features (saved searches, saved opportunities) actually work.
 * Renders nothing.
 */
export function AuthSession() {
  useEffect(() => {
    initAuthSession();
  }, []);
  return null;
}
