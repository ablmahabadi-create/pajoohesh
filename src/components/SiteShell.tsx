"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  Compass,
  Globe2,
  LayoutDashboard,
  LogIn,
  Menu,
  Monitor,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { useSignedIn } from "@/lib/auth-session";
import { PUBLIC_LINKS } from "@/lib/content";
import { BRAND } from "@/lib/brand";

const nav = [
  { href: "", icon: Compass, fa: "خانه", en: "Home" },
  { href: "/opportunities", icon: BookOpen, fa: "فرصت‌های پژوهشی", en: "Opportunities" },
  { href: "/needs", icon: Globe2, fa: "نیازهای پژوهشی", en: "Research needs" },
  { href: "/atlas", icon: LayoutDashboard, fa: "کاوش علمی", en: "Research atlas" },
];

type Theme = "system" | "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("atlas-theme", theme);
  } catch {
    // Storage may be unavailable; the theme still applies for this page view.
  }
}

function ThemeToggle({ en }: { en: boolean }) {
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const saved = (() => {
      try {
        return localStorage.getItem("atlas-theme");
      } catch {
        return null;
      }
    })();
    const initial: Theme =
      saved === "light" || saved === "dark" ? saved : "system";
    const frame = requestAnimationFrame(() => setTheme(initial));
    return () => cancelAnimationFrame(frame);
  }, []);

  function cycle() {
    const next: Theme =
      theme === "system" ? "light" : theme === "light" ? "dark" : "system";
    setTheme(next);
    applyTheme(next);
  }

  const label =
    theme === "light"
      ? en
        ? "Light theme"
        : "پوسته روشن"
      : theme === "dark"
        ? en
          ? "Dark theme"
          : "پوسته تیره"
        : en
          ? "System theme"
          : "پوسته سامانه";
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  return (
    <button
      type="button"
      className="icon-btn"
      onClick={cycle}
      aria-label={label}
      title={label}
    >
      <Icon size={18} />
    </button>
  );
}

export function SiteShell({
  lang,
  children,
}: {
  lang: string;
  children: ReactNode;
}) {
  const en = lang === "en";
  const pathname = usePathname() || `/${lang}`;
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  const signedIn = useSignedIn();

  const rest = pathname.replace(/^\/(fa|en)(?=\/|$)/, "") || "";
  const switchHref = `/${en ? "fa" : "en"}${rest}`;
  const isActive = (href: string) =>
    href === ""
      ? rest === ""
      : rest === href || rest.startsWith(`${href}/`);

  return (
    <>
      <a className="skip" href="#main">
        {en ? "Skip to content" : "پرش به محتوا"}
      </a>
      <header className="site-head">
        <div className="wrap site-head-inner">
          <Link className="logo" href={`/${lang}`} aria-label={en ? "Gitira home" : "خانه گیتیرا"}>
            <span className="logo-mark" aria-hidden="true">
              <Globe2 size={20} />
            </span>
            <span className="logo-text">
              {en ? BRAND.name.en : BRAND.name.fa}
              <small>{en ? "Research atlas" : "اطلس پژوهش"}</small>
            </span>
          </Link>

          <nav className="site-nav" aria-label={en ? "Main navigation" : "ناوبری اصلی"}>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={`/${lang}${item.href}`}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {en ? item.en : item.fa}
              </Link>
            ))}
          </nav>

          <div className="site-actions">
            <ThemeToggle en={en} />
            <Link className="icon-btn lang-btn" href={switchHref} aria-label={en ? "Switch to Persian" : "تغییر به انگلیسی"}>
              {en ? "فا" : "EN"}
            </Link>
            {signedIn ? (
              <Link className="primary sm" href={`/${lang}/workspace`}>
                <LayoutDashboard size={16} />
                {en ? "Workspace" : "میزکار"}
              </Link>
            ) : (
              <Link className="primary sm" href={`/${lang}/login`}>
                <LogIn size={16} />
                {en ? "Sign in" : "ورود"}
              </Link>
            )}
            <button
              type="button"
              className="icon-btn menu-btn"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? (en ? "Close menu" : "بستن منو") : en ? "Open menu" : "باز کردن منو"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" className="mobile-nav" aria-label={en ? "Mobile navigation" : "ناوبری موبایل"}>
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={`/${lang}${item.href}`} aria-current={isActive(item.href) ? "page" : undefined}>
                  <Icon size={18} />
                  {en ? item.en : item.fa}
                </Link>
              );
            })}
          </nav>
        )}
      </header>
      <main id="main" className="wrap page-main">
        {children}
      </main>
      <footer className="site-foot">
        <div className="wrap site-foot-grid">
          <div>
            <Link className="logo" href={`/${lang}`}>
              <span className="logo-mark" aria-hidden="true">
                <Globe2 size={18} />
              </span>
              <span className="logo-text">{en ? BRAND.name.en : BRAND.name.fa}</span>
            </Link>
            <p>
              {en
                ? "A living atlas for discovering research funding, fellowships, calls and needs — with transparent sources."
                : "اطلس زنده‌ای برای کشف حمایت‌های پژوهشی، فرصت‌های مطالعاتی، فراخوان‌ها و نیازهای پژوهشی — با منابع شفاف."}
            </p>
          </div>
          <div>
            <strong>{en ? "Discover" : "کشف"}</strong>
            <Link href={`/${lang}/opportunities`}>{en ? "Opportunities" : "فرصت‌های پژوهشی"}</Link>
            <Link href={`/${lang}/needs`}>{en ? "Research needs" : "نیازهای پژوهشی"}</Link>
            <Link href={`/${lang}/atlas`}>{en ? "Research atlas" : "کاوش علمی"}</Link>
          </div>
          <div>
            <strong>{en ? "Account" : "حساب کاربری"}</strong>
            <Link href={`/${lang}/login`}>{en ? "Sign in" : "ورود"}</Link>
            <Link href={`/${lang}/login?mode=register`}>{en ? "Create account" : "ثبت‌نام"}</Link>
            <Link href={`/${lang}/login?mode=reset`}>{en ? "Reset password" : "بازیابی رمز عبور"}</Link>
          </div>
          <div>
            <strong>{en ? "Data" : "داده‌ها"}</strong>
            <span className="foot-note">
              {en
                ? "All records are fetched live from the Gitira API."
                : "همه اطلاعات به‌صورت زنده از API گیتیرا دریافت می‌شوند."}
            </span>
          </div>
        </div>
        <nav className="wrap site-foot-public" aria-label={en ? "Public pages" : "صفحات عمومی"}>
          {PUBLIC_LINKS.map((item) => (
            <Link key={item.href} href={`/${lang}${item.href}`}>
              {en ? item.label.en : item.label.fa}
            </Link>
          ))}
        </nav>
        <div className="wrap site-foot-bottom">
          <span>© {new Date().getFullYear()} {en ? BRAND.name.en : BRAND.name.fa}</span>
          <span>{en ? "Research discovery platform" : "سامانه کشف و مدیریت فرصت‌های پژوهشی"}</span>
        </div>
      </footer>
    </>
  );
}

export function formatDate(value: string | null | undefined, lang: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "en" ? "en" : "fa-IR", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}
