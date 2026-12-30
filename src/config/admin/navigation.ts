import {
  Activity,
  BookOpen,
  CircleUserRound,
  Clock3,
  FileInput,
  Inbox,
  LayoutDashboard,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AdminCapabilities } from "@/lib/admin-roles";

export type AdminLanguage = "fa" | "en";
export type AdminTheme = "system" | "light" | "dark";

export type AdminNavPage = {
  path: string;
  fa: string;
  en: string;
  keywords: string;
  icon: LucideIcon;
  allowed: (caps: AdminCapabilities) => boolean;
};

export type AdminNavGroup = {
  id: string;
  fa: string;
  en: string;
  icon: LucideIcon;
  pages: AdminNavPage[];
};

export type AdminBreadcrumbItem = {
  label: string;
  href?: string;
};

export type AdminRouteInfo = {
  page?: AdminNavPage;
  group?: AdminNavGroup;
  title: string;
  detail: boolean;
  breadcrumb: AdminBreadcrumbItem[];
};

export const ADMIN_THEME_OPTIONS: { id: AdminTheme; fa: string; en: string }[] = [
  { id: "light", fa: "روشن", en: "Light" },
  { id: "dark", fa: "تیره", en: "Dark" },
  { id: "system", fa: "سامانه", en: "System" },
];

/**
 * Real Gitira admin routes. Permissions mirror src/lib/admin-roles.ts and the
 * previous AdminShell; the backend still enforces every action.
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "overview",
    fa: "عملیات",
    en: "Operations",
    icon: LayoutDashboard,
    pages: [
      {
        path: "",
        fa: "داشبورد مدیریت",
        en: "Admin dashboard",
        keywords: "dashboard home overview داشبورد نمای کلی",
        icon: LayoutDashboard,
        allowed: (caps) => caps.isAdmin,
      },
    ],
  },
  {
    id: "information",
    fa: "انتشار",
    en: "Publishing",
    icon: BookOpen,
    pages: [
      {
        path: "/content",
        fa: "مدیریت محتوای پژوهشی",
        en: "Research content",
        keywords: "content records opportunities conferences resources مدیریت محتوا فرصت همایش منابع",
        icon: BookOpen,
        allowed: (caps) => caps.canAccessContent,
      },
    ],
  },
  {
    id: "editorial",
    fa: "بررسی و تحریریه",
    en: "Review and editorial",
    icon: Clock3,
    pages: [
      {
        path: "/queue",
        fa: "صف تحریریه",
        en: "Editorial queue",
        keywords: "queue review editorial صف بررسی تحریریه",
        icon: Clock3,
        allowed: (caps) => caps.canReview,
      },
      {
        path: "/inbox",
        fa: "صندوق پیشنهادها",
        en: "Suggestions inbox",
        keywords: "inbox suggestions corrections صندوق پیشنهادها اصلاحات",
        icon: Inbox,
        allowed: (caps) => caps.canAccessInbox,
      },
    ],
  },
  {
    id: "data",
    fa: "داده",
    en: "Data",
    icon: FileInput,
    pages: [{ path: "/imports", fa: "ورود گروهی اطلاعات", en: "Bulk data import", keywords: "import upload bulk ورود گروهی داده", icon: FileInput, allowed: (caps) => caps.canUseImports }],
  },
  {
    id: "access",
    fa: "کاربران",
    en: "Users",
    icon: Users,
    pages: [
      {
        path: "/users",
        fa: "مدیریت کاربران",
        en: "User management",
        keywords: "users accounts roles مدیریت کاربران حساب نقش",
        icon: Users,
        allowed: (caps) => caps.isAdmin,
      },
      {
        path: "/roles",
        fa: "نقش‌ها",
        en: "Roles",
        keywords: "roles groups access نقش گروه دسترسی",
        icon: ShieldCheck,
        allowed: (caps) => caps.isAdmin,
      },
    ],
  },
  {
    id: "security",
    fa: "سامانه",
    en: "System",
    icon: ShieldCheck,
    pages: [
      {
        path: "/audit",
        fa: "گزارش فعالیت‌ها",
        en: "Activity log",
        keywords: "audit activity log گزارش فعالیت",
        icon: Activity,
        allowed: (caps) => caps.isAdmin,
      },
      {
        path: "/sessions",
        fa: "نشست‌های فعال",
        en: "Active sessions",
        keywords: "sessions security login نشست امنیت ورود",
        icon: ShieldCheck,
        allowed: () => true,
      },
    ],
  },
  {
    id: "account",
    fa: "حساب کاربری",
    en: "Account",
    icon: CircleUserRound,
    pages: [
      {
        path: "/profile",
        fa: "پروفایل من",
        en: "My profile",
        keywords: "profile account پروفایل حساب",
        icon: CircleUserRound,
        allowed: () => true,
      },
    ],
  },
];

export function adminText(lang: AdminLanguage, fa: string, en: string): string {
  return lang === "fa" ? fa : en;
}

export function normalizeAdminPath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed || "/";
}

export function adminHref(lang: AdminLanguage, path: string): string {
  return `/${lang}/admin${path}`;
}

export function isAdminHrefActive(pathname: string, href: string, path: string): boolean {
  const clean = normalizeAdminPath(pathname);
  const target = normalizeAdminPath(href);
  if (!path) return clean === target;
  return clean === target || clean.startsWith(`${target}/`);
}

export function getAdminNavGroups(caps: AdminCapabilities): AdminNavGroup[] {
  const groups = ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    pages: group.pages.filter((page) => page.allowed(caps)),
  })).filter((group) => group.pages.length > 0);
  const overview = groups.find((group) => group.id === "overview");
  const accountPages = groups.flatMap((group) => group.pages).filter((page) => ["/users", "/roles", "/sessions", "/audit"].includes(page.path));
  const access = accountPages.length ? { id: "access", fa: "کاربران و دسترسی‌ها", en: "Users and access", icon: Users, pages: accountPages } : undefined;
  const other = groups.map((group) => ({ ...group, pages: group.pages.filter((page) => !["/users", "/roles", "/sessions", "/audit"].includes(page.path)) })).filter((group) => group.id !== "overview" && group.pages.length);
  return [...(overview ? [overview] : []), ...(access ? [access] : []), ...other];
}

export function flattenAdminPages(groups: AdminNavGroup[]): AdminNavPage[] {
  return groups.flatMap((group) => group.pages);
}

export function resolveAdminRoute(
  pathname: string,
  lang: AdminLanguage,
  groups: AdminNavGroup[],
): AdminRouteInfo {
  const clean = normalizeAdminPath(pathname);
  const pages = flattenAdminPages(groups);

  const detailMatch = clean.match(new RegExp(`^/${lang}/admin/users/([^/]+)$`));
  if (detailMatch) {
    const usersPage = pages.find((page) => page.path === "/users");
    if (usersPage) {
      const group = groups.find((item) => item.pages.includes(usersPage));
      const detailTitle = detailMatch[1] === "new" ? adminText(lang, "ایجاد کاربر", "Create user") : adminText(lang, "جزئیات کاربر", "User details");
      return {
        page: usersPage,
        group,
        title: detailTitle,
        detail: true,
        breadcrumb: [
          ...(group ? [{ label: group[lang] }] : []),
          { label: usersPage[lang], href: adminHref(lang, usersPage.path) },
          { label: detailTitle },
        ],
      };
    }
  }

  for (const group of groups) {
    for (const page of group.pages) {
      if (isAdminHrefActive(pathname, adminHref(lang, page.path), page.path)) {
        return {
          page,
          group,
          title: page[lang],
          detail: false,
          breadcrumb: [{ label: group[lang] }, { label: page[lang] }],
        };
      }
    }
  }

  return { title: "", detail: false, breadcrumb: [] };
}
