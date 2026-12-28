"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { adminFetch, clearTokens, isAuthenticated } from "@/lib/admin-session";
import { getAdminCapabilities } from "@/lib/admin-roles";
import { AdminAccessProvider } from "./AdminAccessContext";
import { AdminLayout } from "./metronic/layout/AdminLayout";
import type { AdminLayoutConfig } from "./metronic/layout/AdminLayoutProvider";
import { AdminStatusScreen, type AdminGateStatus } from "./metronic/layout/AdminStatusScreen";
import {
  ADMIN_NAV_GROUPS,
  flattenAdminPages,
  getAdminNavGroups,
  resolveAdminRoute,
  type AdminLanguage,
  type AdminTheme,
} from "@/config/admin/navigation";

type Identity = { id: string; name: string; roles: string[]; isSuperuser: boolean };
type Preferences = {
  collapsed: boolean;
  compact: boolean;
  groups: string[];
  pinned: string[];
  recent: string[];
  theme: AdminTheme;
};

const defaults: Preferences = {
  collapsed: false,
  compact: false,
  groups: ADMIN_NAV_GROUPS.map((group) => group.id),
  pinned: [],
  recent: [],
  theme: "system",
};

function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function readPreferences(id: string): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(`gitira-admin-ui:${id}`) || "{}");
    const strings = (input: unknown) =>
      Array.isArray(input)
        ? input.filter((item): item is string => typeof item === "string")
        : [];
    return {
      collapsed: value.collapsed === true,
      compact: value.compact === true,
      groups: Array.isArray(value.groups) ? strings(value.groups) : defaults.groups,
      pinned: strings(value.pinned),
      recent: strings(value.recent),
      theme: ["light", "dark", "system"].includes(value.theme) ? value.theme : "system",
    };
  } catch {
    return defaults;
  }
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/fa/admin";
  const router = useRouter();
  const lang: AdminLanguage = pathname.startsWith("/en/") ? "en" : "fa";
  const loginRoute = /\/admin\/login\/?$/.test(pathname);
  const [identity, setIdentity] = React.useState<Identity | null>(null);
  const [gate, setGate] = React.useState<"checking" | "allowed" | "network" | "server" | "denied">("checking");
  const [retry, setRetry] = React.useState(0);
  const [preferences, setPreferences] = React.useState<Preferences>(defaults);
  const [preferencesReady, setPreferencesReady] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const caps = React.useMemo(
    () => getAdminCapabilities(identity?.roles ?? [], identity?.isSuperuser ?? false),
    [identity],
  );
  const groups = React.useMemo(() => getAdminNavGroups(caps), [caps]);
  const pages = React.useMemo(() => flattenAdminPages(groups), [groups]);
  const route = React.useMemo(
    () => resolveAdminRoute(pathname, lang, groups),
    [pathname, lang, groups],
  );
  const activePage = route.page;

  React.useEffect(() => {
    if (loginRoute) return;
    let active = true;
    async function verify() {
      if (!isAuthenticated()) {
        router.replace(`/${lang}/admin/login`);
        return;
      }
      try {
        const response = await adminFetch("/auth/me/");
        if (!active) return;
        if (response.status === 401) {
          clearTokens();
          router.replace(`/${lang}/admin/login`);
          return;
        }
        if (response.status === 403) {
          setGate("denied");
          return;
        }
        if (!response.ok) {
          setGate("server");
          return;
        }
        const data = await response.json();
        if (!active) return;
        const roles = Array.isArray(data.roles)
          ? data.roles.filter((role: unknown): role is string => typeof role === "string")
          : [];
        const isSuperuser = data.is_superuser === true;
        if (!getAdminCapabilities(roles, isSuperuser).isStaff) {
          setGate("denied");
          return;
        }
        if (typeof data.id !== "number" && typeof data.id !== "string") {
          setGate("server");
          return;
        }
        const name =
          [data.first_name, data.last_name]
            .filter((value) => typeof value === "string" && value.trim())
            .join(" ") || (typeof data.username === "string" ? data.username : "");
        setIdentity((current) =>
          current &&
          current.id === String(data.id) &&
          current.name === name &&
          current.isSuperuser === isSuperuser &&
          JSON.stringify(current.roles) === JSON.stringify(roles)
            ? current
            : { id: String(data.id), name, roles, isSuperuser },
        );
        setGate("allowed");
      } catch {
        if (active) setGate("network");
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [loginRoute, lang, pathname, retry, router]);

  React.useEffect(() => {
    if (!identity) return;
    const frame = requestAnimationFrame(() => {
      setPreferences(readPreferences(identity.id));
      setPreferencesReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [identity]);

  React.useEffect(() => {
    if (!identity || !preferencesReady) return;
    try {
      localStorage.setItem(`gitira-admin-ui:${identity.id}`, JSON.stringify(preferences));
    } catch {
      // Ignore unavailable storage.
    }
  }, [identity, preferences, preferencesReady]);

  React.useEffect(() => {
    if (!activePage || !preferencesReady) return;
    const frame = requestAnimationFrame(() =>
      setPreferences((current) =>
        current.recent[0] === activePage.path
          ? current
          : {
              ...current,
              recent: [
                activePage.path,
                ...current.recent.filter((path) => path !== activePage.path),
              ].slice(0, 5),
            },
      ),
    );
    return () => cancelAnimationFrame(frame);
  }, [activePage, preferencesReady]);

  React.useEffect(() => {
    if (gate !== "allowed" || !identity || loginRoute || activePage) return;
    router.replace(`/${lang}/admin${caps.landing}`);
  }, [activePage, caps.landing, gate, identity, lang, loginRoute, router]);

  const setTheme = React.useCallback((theme: AdminTheme) => {
    setPreferences((current) => ({ ...current, theme }));
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    setPreferences((current) => ({ ...current, collapsed: !current.collapsed }));
  }, []);

  const togglePinned = React.useCallback((path: string) => {
    setPreferences((current) => ({
      ...current,
      pinned: toggleValue(current.pinned, path),
    }));
  }, []);

  const handleLogout = React.useCallback(() => {
    clearTokens();
    router.replace(`/${lang}/admin/login`);
  }, [lang, router]);

  if (loginRoute) return <>{children}</>;

  if (gate !== "allowed" || !identity || !activePage) {
    const status: AdminGateStatus = gate === "checking" || gate === "allowed" ? "loading" : gate;
    return (
      <AdminStatusScreen
        status={status}
        lang={lang}
        theme={preferences.theme}
        onRetry={
          status === "network" || status === "server"
            ? () => {
                setGate("checking");
                setRetry((value) => value + 1);
              }
            : undefined
        }
        onReturnToLogin={handleLogout}
      />
    );
  }

  const dir = lang === "fa" ? "rtl" : "ltr";
  const config: AdminLayoutConfig = {
    lang,
    dir,
    theme: preferences.theme,
    collapsed: preferences.collapsed,
    mobileOpen,
    pathname,
    groups,
    pages,
    pinned: preferences.pinned,
    recent: preferences.recent,
    baseTitle: route.title,
    baseBreadcrumb: route.breadcrumb,
    user: { name: identity.name, roles: identity.roles, isSuperuser: identity.isSuperuser },
    onThemeChange: setTheme,
    onToggleCollapsed: toggleCollapsed,
    onMobileOpenChange: setMobileOpen,
    onTogglePinned: togglePinned,
    onLogout: handleLogout,
  };

  return (
    <AdminAccessProvider value={{ roles: identity.roles, isSuperuser: identity.isSuperuser, caps }}>
      <AdminLayout config={config}>{children}</AdminLayout>
    </AdminAccessProvider>
  );
}
