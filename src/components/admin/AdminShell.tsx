"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { isAuthenticated, clearTokens, checkAdminAccess } from "@/lib/admin-session";
import styles from "@/app/[lang]/admin/admin.module.css";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/fa/admin";
  const router = useRouter();
  const loginRoute = /\/admin\/login\/?$/.test(pathname);
  const lang = pathname.startsWith("/en/") ? "en" : "fa";
  const [gate, setGate] = React.useState<"checking" | "allowed" | "denied">(loginRoute ? "allowed" : "checking");

  React.useEffect(() => {
    let active = true;
    if (loginRoute) { setGate("allowed"); return () => { active = false; }; }
    setGate("checking");
    (async () => {
      if (!isAuthenticated()) {
        if (active) { setGate("denied"); router.replace(`/${lang}/admin/login`); }
        return;
      }
      const result = await checkAdminAccess();
      if (!active) return;
      if (!result.allowed) {
        clearTokens();
        setGate("denied");
        router.replace(`/${lang}/admin/login`);
      } else setGate("allowed");
    })();
    return () => { active = false; };
  }, [pathname, loginRoute, lang, router]);

  if (loginRoute) return <>{children}</>;
  if (gate !== "allowed") return <main className={styles.loadingContainer} role="status">{lang === "en" ? "Verifying administrator access…" : "در حال بررسی دسترسی مدیر…"}</main>;

  const links = [
    { path: "", fa: "داشبورد", en: "Dashboard" },
    { path: "/users", fa: "کاربران", en: "Users" },
    { path: "/audit", fa: "لاگ‌ها", en: "Audit log" },
  ];
  const handleLogout = () => { clearTokens(); router.replace(`/${lang}/admin/login`); };

  return <div className={styles.adminLayout} dir={lang === "fa" ? "rtl" : "ltr"}>
    <header className={styles.adminHeader}>
      <Link href={`/${lang}/admin`} className={styles.adminLogo}>اطلس مکانیکال</Link>
      <nav className={styles.adminNav} aria-label={lang === "en" ? "Admin navigation" : "ناوبری مدیریت"}>
        {links.map(link => {
          const href = `/${lang}/admin${link.path}`;
          const active = link.path ? pathname.startsWith(href) : pathname.replace(/\/$/, "") === href;
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`${styles.adminNavLink} ${active ? styles.adminNavLinkActive : ""}`}>{lang === "en" ? link.en : link.fa}</Link>;
        })}
      </nav>
      <button onClick={handleLogout} className={styles.btn} type="button">{lang === "en" ? "Sign out" : "خروج"}</button>
    </header>
    <main className={styles.adminMain}>{children}</main>
  </div>;
}
