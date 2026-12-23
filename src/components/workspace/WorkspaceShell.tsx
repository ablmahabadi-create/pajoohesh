"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  CalendarDays,
  Eye,
  Folder,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  NotebookPen,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { WorkspaceGate } from "@/components/workspace-gate";
import { api } from "@/lib/api";
import { signOut } from "@/lib/auth-session";
import { useSession, wsList, WS_PAGE_MAX } from "@/lib/workspace-client";

/**
 * R07 workspace chrome. Wraps every workspace section: a session gate for
 * signed-out visitors and, for signed-in researchers, a personal sidebar and
 * greeting header around the section content. Data always comes from the real
 * /me/* APIs — this shell renders no mock state.
 */

type SectionDef = {
  id: string;
  href: string;
  label: string;
  Icon: typeof Bookmark;
};

export const WORKSPACE_SECTIONS: SectionDef[] = [
  { id: "overview", href: "/workspace", label: "نمای کلی|Overview", Icon: LayoutDashboard },
  { id: "saved", href: "/workspace/saved", label: "ذخیره‌ها|Saved", Icon: Bookmark },
  { id: "folders", href: "/workspace/folders", label: "پوشه‌ها|Folders", Icon: Folder },
  { id: "compare", href: "/workspace/compare", label: "مقایسه|Compare", Icon: Scale },
  { id: "notes", href: "/workspace/notes", label: "یادداشت‌ها|Notes", Icon: NotebookPen },
  { id: "planner", href: "/workspace/planner", label: "برنامه‌ریز|Planner", Icon: ListChecks },
  { id: "calendar", href: "/workspace/calendar", label: "تقویم|Calendar", Icon: CalendarDays },
  { id: "watchlist", href: "/workspace/watchlist", label: "دیده‌بان|Watchlist", Icon: Eye },
  { id: "searches", href: "/workspace/searches", label: "جست‌وجوهای ذخیره‌شده|Saved searches", Icon: Search },
  { id: "alerts", href: "/workspace/alerts", label: "هشدارها|Alert rules", Icon: Bell },
  { id: "notifications", href: "/workspace/notifications", label: "اعلان‌ها|Notifications", Icon: Bell },
  { id: "history", href: "/workspace/history", label: "تاریخچه|History", Icon: History },
];

const ACCOUNT_SECTIONS: SectionDef[] = [
  { id: "profile", href: "/workspace/profile", label: "پروفایل|Profile", Icon: User },
  { id: "settings", href: "/workspace/settings", label: "تنظیمات|Settings", Icon: Settings },
  { id: "security", href: "/workspace/security", label: "امنیت|Security", Icon: ShieldCheck },
];

export function WorkspaceShell({
  lang,
  active,
  gateTitle,
  gateDesc,
  children,
}: {
  lang: string;
  active: string;
  gateTitle?: string;
  gateDesc?: string;
  children: ReactNode;
}) {
  const en = lang === "en";
  const t = (fa: string, enText?: string) =>
    en ? (enText ?? fa.split("|")[1] ?? fa) : fa.split("|")[0];
  const session = useSession();
  const router = useRouter();
  const [unread, setUnread] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (session.status !== "signed-in") return;
    let requestActive = true;
    api.me.notifications
      .list({ page_size: WS_PAGE_MAX })
      .then((page) => {
        if (!requestActive) return;
        const unreadCount = wsList(page).filter((item) => !item.read_at).length;
        setUnread(unreadCount);
      })
      .catch(() => {
        if (requestActive) setUnread(null);
      });
    return () => {
      requestActive = false;
    };
  }, [session.status]);

  if (session.status !== "signed-in") {
    return (
      <WorkspaceGate
        lang={lang}
        title={gateTitle ?? t("میزکار با حساب کاربری فعال می‌شود|The workspace opens with an account")}
        desc={gateDesc}
      />
    );
  }

  const user = session.user;
  const displayName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username;
  const todayFa = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "full",
    timeZone: "Asia/Tehran",
  }).format(new Date());
  const todayEn = new Intl.DateTimeFormat("en", {
    dateStyle: "full",
    timeZone: "Asia/Tehran",
  }).format(new Date());

  async function handleSignOut() {
    setLeaving(true);
    await signOut();
    router.push(`/${lang}`);
    router.refresh();
  }

  const navItem = (section: SectionDef) => (
    <li key={section.id}>
      <Link
        className={`ws-nav-link${active === section.id ? " is-active" : ""}`}
        href={`/${lang}${section.href}`}
        aria-current={active === section.id ? "page" : undefined}
      >
        <section.Icon size={16} aria-hidden="true" />
        <span>{t(section.label)}</span>
        {section.id === "notifications" && unread !== null && unread > 0 && (
          <span className="ws-unread" aria-label={t("خوانده‌نشده", "unread")}>
            {unread.toLocaleString(en ? "en" : "fa-IR")}
          </span>
        )}
      </Link>
    </li>
  );

  return (
    <div className="ws-frame">
      <aside className="ws-sidebar" aria-label={t("بخش‌های میزکار", "Workspace sections")}>
        <div className="ws-identity">
          <span className="ws-avatar" aria-hidden="true">
            {(displayName || "?").trim().charAt(0).toUpperCase()}
          </span>
          <span className="ws-identity-name">
            <bdi>{displayName}</bdi>
          </span>
        </div>
        <nav className="ws-nav">
          <ul>{WORKSPACE_SECTIONS.map(navItem)}</ul>
          <p className="ws-nav-caption">{t("حساب کاربری", "Account")}</p>
          <ul>{ACCOUNT_SECTIONS.map(navItem)}</ul>
        </nav>
      </aside>
      <div className="ws-body">
        <header className="ws-topbar">
          <div>
            <p className="ws-greeting">
              {t("سلام", "Hello")}، <bdi>{displayName}</bdi>
            </p>
            <p className="ws-today">{en ? todayEn : todayFa}</p>
          </div>
          <div className="ws-topbar-actions">
            <Link className="outline sm" href={`/${lang}/workspace/notifications`}>
              <Bell size={15} aria-hidden="true" />
              {t("اعلان‌ها", "Notifications")}
              {unread !== null && unread > 0 && (
                <span className="ws-unread">{unread.toLocaleString(en ? "en" : "fa-IR")}</span>
              )}
            </Link>
            <button
              type="button"
              className="outline sm"
              onClick={handleSignOut}
              disabled={leaving}
            >
              <LogOut size={15} aria-hidden="true" />
              {leaving ? t("در حال خروج…", "Signing out…") : t("خروج", "Sign out")}
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

/** Honest loading skeleton for workspace sections. */
export function WorkspaceLoading({ en }: { en: boolean }) {
  const lines = useMemo(() => [90, 70, 80, 55, 75] as const, []);
  return (
    <div className="ws-skeleton" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{en ? "Loading…" : "در حال بارگذاری…"}</span>
      {lines.map((width, index) => (
        <span
          key={index}
          className="ws-skeleton-line"
          style={{ width: `${width}%` }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
