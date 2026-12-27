"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Monitor, Moon, Sun, X } from "lucide-react";
import { isAuthenticated, clearTokens, fetchStaffIdentity } from "@/lib/admin-session";
import { getAdminCapabilities, type AdminCapabilities } from "@/lib/admin-roles";
import { AdminAccessProvider } from "./AdminAccessContext";
import styles from "@/app/[lang]/admin/admin.module.css";

type Theme = "system" | "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("atlas-theme", theme);
  } catch {
    // Storage may be unavailable; the theme still applies for this view.
  }
}

function navItems(lang: string, caps: AdminCapabilities) {
  const items = [
    { path: "", fa: "داشبورد", en: "Dashboard", enabled: caps.isAdmin },
    { path: "/users", fa: "کاربران", en: "Users", enabled: caps.isAdmin },
    { path: "/content", fa: "مدیریت محتوا", en: "Content", enabled: caps.canAccessContent },
    { path: "/queue", fa: "صف تحریریه", en: "Review queue", enabled: caps.canReview },
    { path: "/imports", fa: "ورود داده", en: "Imports", enabled: caps.canUseImports },
    { path: "/inbox", fa: "پیشنهادها و اصلاحات", en: "Inbox", enabled: caps.canAccessInbox },
    { path: "/profile", fa: "پروفایل", en: "Profile", enabled: true },
    { path: "/sessions", fa: "نشست‌ها", en: "Sessions", enabled: true },
    { path: "/audit", fa: "گزارش فعالیت", en: "Audit log", enabled: caps.isAdmin },
  ];
  const base = `/${lang}/admin`;
  return items
    .filter(item => item.enabled)
    .map(item => ({ ...item, href: base + item.path, label: lang === "en" ? item.en : item.fa }));
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/fa/admin";
  const router = useRouter();
  const loginRoute = /\/admin\/login\/?$/.test(pathname);
  const lang = pathname.startsWith("/en/") ? "en" : "fa";
  const [gate, setGate] = React.useState<"checking" | "allowed">(loginRoute ? "allowed" : "checking");
  const [access, setAccess] = React.useState<{ roles: string[]; isSuperuser: boolean } | null>(null);
  const [navOpen, setNavOpen] = React.useState(false);
  const [theme, setTheme] = React.useState<Theme>("system");
  const caps = React.useMemo(() => getAdminCapabilities(access?.roles ?? [], access?.isSuperuser ?? false), [access]);
  const links = navItems(lang, caps);
  const base = `/${lang}/admin`;
  const currentAllowed = React.useMemo(() => {
    if (loginRoute || gate !== "allowed" || !access) return true;
    return links.some(link => link.path ? pathname === link.href || pathname.startsWith(`${link.href}/`) : pathname.replace(/\/$/, "") === base);
  }, [loginRoute, gate, access, links, pathname, base]);

  React.useEffect(() => {
    const saved = (() => {
      try {
        return localStorage.getItem("atlas-theme");
      } catch {
        return null;
      }
    })();
    const initial: Theme = saved === "light" || saved === "dark" ? saved : "system";
    const frame = requestAnimationFrame(() => setTheme(initial));
    return () => cancelAnimationFrame(frame);
  }, []);

  React.useEffect(() => {
    if (loginRoute) return;
    let active = true;
    (async () => {
      if (!isAuthenticated()) {
        if (active) router.replace(`/${lang}/admin/login`);
        return;
      }
      const result = await fetchStaffIdentity();
      if (!active) return;
      if (!result.allowed) {
        clearTokens();
        router.replace(`/${lang}/admin/login`);
        return;
      }
      setAccess({ roles: result.roles, isSuperuser: result.isSuperuser });
      setGate("allowed");
    })();
    return () => { active = false; };
  }, [pathname, loginRoute, lang, router]);

  React.useEffect(() => {
    if (loginRoute || gate !== "allowed" || !access || currentAllowed) return;
    router.replace(base + caps.landing);
  }, [loginRoute, gate, access, currentAllowed, base, caps.landing, router]);

  if (loginRoute) return <>{children}</>;
  if (gate !== "allowed" || !access || !currentAllowed) {
    return <main className={styles.loadingContainer} role="status">{lang === "en" ? "Verifying administrator access…" : "در حال بررسی دسترسی مدیر…"}</main>;
  }

  const handleLogout = () => { clearTokens(); router.replace(`/${lang}/admin/login`); };

  function cycleTheme() {
    const next: Theme = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
    setTheme(next);
    applyTheme(next);
  }

  const themeLabel = theme === "light"
    ? (lang === "en" ? "Light theme" : "پوسته روشن")
    : theme === "dark"
      ? (lang === "en" ? "Dark theme" : "پوسته تیره")
      : (lang === "en" ? "System theme" : "پوسته سامانه");
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  return <AdminAccessProvider value={{ roles: access.roles, isSuperuser: access.isSuperuser, caps }}>
    <div className={styles.adminLayout} dir={lang === "fa" ? "rtl" : "ltr"}>
      <header className={styles.adminHeader}>
        <div className={styles.adminHeaderTop}>
          <Link href={base} className={styles.adminLogo}>{lang === "en" ? "PajouhNama" : "پژوه‌نما"}</Link>
          <div className={styles.adminHeaderTools}>
            <button type="button" onClick={cycleTheme} className={styles.btn} aria-label={themeLabel} title={themeLabel}><ThemeIcon size={18} aria-hidden /></button>
            <button type="button" className={`${styles.btn} ${styles.menuToggle}`} aria-expanded={navOpen} aria-controls="admin-nav" onClick={() => setNavOpen(v => !v)}>
              {navOpen ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
              <span>{lang === "en" ? "Menu" : "منو"}</span>
            </button>
            <button onClick={handleLogout} className={styles.btn} type="button">{lang === "en" ? "Sign out" : "خروج"}</button>
          </div>
        </div>
        <nav id="admin-nav" className={`${styles.adminNav} ${navOpen ? styles.adminNavOpen : ""}`} aria-label={lang === "en" ? "Admin navigation" : "ناوبری مدیریت"}>
          {links.map(link => {
            const active = link.path ? pathname === link.href || pathname.startsWith(`${link.href}/`) : pathname.replace(/\/$/, "") === base;
            return <Link key={link.href} href={link.href} onClick={() => setNavOpen(false)} aria-current={active ? "page" : undefined} className={`${styles.adminNavLink} ${active ? styles.adminNavLinkActive : ""}`}>{link.label}</Link>;
          })}
        </nav>
      </header>
      <main className={styles.adminMain}>{children}</main>
    </div>
  </AdminAccessProvider>;
}
