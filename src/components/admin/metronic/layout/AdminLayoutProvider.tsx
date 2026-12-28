"use client";

import * as React from "react";
import { useSyncExternalStore } from "react";
import type {
  AdminBreadcrumbItem,
  AdminLanguage,
  AdminNavGroup,
  AdminNavPage,
  AdminTheme,
} from "@/config/admin/navigation";

export type AdminLayoutUser = {
  name: string;
  roles: string[];
  isSuperuser: boolean;
};

export type AdminLayoutConfig = {
  lang: AdminLanguage;
  dir: "rtl" | "ltr";
  theme: AdminTheme;
  collapsed: boolean;
  mobileOpen: boolean;
  pathname: string;
  groups: AdminNavGroup[];
  pages: AdminNavPage[];
  pinned: string[];
  recent: string[];
  baseTitle: string;
  baseBreadcrumb: AdminBreadcrumbItem[];
  user: AdminLayoutUser;
  onThemeChange: (theme: AdminTheme) => void;
  onToggleCollapsed: () => void;
  onMobileOpenChange: (open: boolean) => void;
  onTogglePinned: (path: string) => void;
  onLogout: () => void;
};

export type AdminLayoutContextValue = AdminLayoutConfig & {
  pageTitle: string;
  breadcrumb: AdminBreadcrumbItem[];
};

type TitleOverride = { path: string; label: string };

// Small external store so a page (for example user details) can publish a real
// record name for the toolbar and breadcrumb without an extra effect or fetch.
let titleOverride: TitleOverride | null = null;
const titleListeners = new Set<() => void>();

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

export function setAdminPageTitle(pathname: string, label: string): void {
  const path = normalizePath(pathname);
  if (titleOverride?.path === path && titleOverride.label === label) return;
  titleOverride = { path, label };
  titleListeners.forEach((listener) => listener());
}

function subscribeTitle(listener: () => void): () => void {
  titleListeners.add(listener);
  return () => {
    titleListeners.delete(listener);
  };
}

function getTitleSnapshot(): TitleOverride | null {
  return titleOverride;
}

function getServerTitleSnapshot(): TitleOverride | null {
  return null;
}

const AdminLayoutContext = React.createContext<AdminLayoutContextValue | null>(null);

export function AdminLayoutProvider({
  config,
  children,
}: {
  config: AdminLayoutConfig;
  children: React.ReactNode;
}) {
  const override = useSyncExternalStore(subscribeTitle, getTitleSnapshot, getServerTitleSnapshot);
  const currentPath = normalizePath(config.pathname);
  const activeOverride = override && override.path === currentPath ? override.label : null;
  const pageTitle = activeOverride ?? config.baseTitle;

  const breadcrumb = React.useMemo<AdminBreadcrumbItem[]>(() => {
    if (!activeOverride || config.baseBreadcrumb.length === 0) return config.baseBreadcrumb;
    return config.baseBreadcrumb.map((item, index) =>
      index === config.baseBreadcrumb.length - 1 ? { label: activeOverride } : item,
    );
  }, [activeOverride, config.baseBreadcrumb]);

  const value = React.useMemo<AdminLayoutContextValue>(
    () => ({ ...config, pageTitle, breadcrumb }),
    [config, pageTitle, breadcrumb],
  );

  return <AdminLayoutContext.Provider value={value}>{children}</AdminLayoutContext.Provider>;
}

export function useAdminLayout(): AdminLayoutContextValue {
  const context = React.useContext(AdminLayoutContext);
  if (!context) throw new Error("useAdminLayout must be used inside AdminLayoutProvider");
  return context;
}
