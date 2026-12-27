"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Monitor, Moon, Sun, X } from "lucide-react";
import { isAuthenticated, clearTokens, checkAdminAccess } from "@/lib/admin-session";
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

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/fa/admin";
  const router = useRouter();
  const loginRoute = /\/admin\/login\/?$/.test(pathname);
  const lang = pathname.startsWith("/en/") ? "en" : "fa";
  const [gate, setGate] = React.useState<"checking" | "allowed" | "denied">(loginRoute ? "allowed" : "checking");
  const [navOpen, setNavOpen] = React.useState(false);
  const [theme, setTheme] = React.useState<Theme>("system");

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
      const result = await checkAdminAccess();
      if (!active) return;
      if (!result.allowed) {
        clearTokens();
        if (active) router.replace(`/${lang}/admin/login`);
      } else setGate("allowed");
    })();
    return () => { active = false; };
  }, [pathname, loginRoute, lang, router]);

  if (loginRoute) return <>{children}</>;
  if (gate !== "allowed") return <main className={styles.loadingContainer} role="status">{lang === "en" ? "Verifying administrator access…" : "در حال بررسی دسترسی مدیر…"}</main>;

  const links = [
    { path: "", fa: "داشبورد", en: "Dashboard" },
    { path: "/users", fa: "کاربران", en: "Users" },
    { path: "/content", fa: "مدیریت محتوا", en: "Content" },
    { path: "/queue", fa: "صف تحریریه", en: "Review queue" },
    { path: "/imports", fa: "ورود داده", en: "Imports" },
    { path: "/inbox", fa: "پیشنهادها و اصلاحات", en: "Inbox" },
    { path: "/profile", fa: "پروفایل", en: "Profile" },
    { path: "/sessions", fa: "نشست‌ها", en: "Sessions" },
    { path: "/audit", fa: "گزارش فعالیت", en: "Audit log" },
  ];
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

  return <div className={styles.adminLayout} dir={lang === "fa" ? "rtl" : "ltr"}>
    <header className={styles.adminHeader}>
      <div className={styles.adminHeaderTop}>
        <Link href={`/${lang}/admin`} className={styles.adminLogo}>{lang === "en" ? "PajouhNama" : "پژوه‌نما"}</Link>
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
          const href = `/${lang}/admin${link.path}`;
          const active = link.path ? pathname.startsWith(href) : pathname.replace(/\/$/, "") === href;
          return <Link key={href} href={href} onClick={() => setNavOpen(false)} aria-current={active ? "page" : undefined} className={`${styles.adminNavLink} ${active ? styles.adminNavLinkActive : ""}`}>{lang === "en" ? link.en : link.fa}</Link>;
        })}
      </nav>
    </header>
    <main className={styles.adminMain}>{children}</main>
  </div>;
}
