"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BookOpen, ChevronDown, ChevronRight, ChevronsLeft, CircleUserRound, Clock3, ExternalLink, FileInput, Globe2, Inbox, LayoutDashboard, LogOut, Monitor, Moon, PanelLeft, Pin, Search, ShieldCheck, Sun, Users, X, type LucideIcon } from "lucide-react";
import { adminFetch, clearTokens, isAuthenticated } from "@/lib/admin-session";
import { getAdminCapabilities, type AdminCapabilities } from "@/lib/admin-roles";
import { AdminAccessProvider } from "./AdminAccessContext";
import pageStyles from "@/app/[lang]/admin/admin.module.css";
import styles from "./AdminShell.module.css";

type Language = "fa" | "en";
type Theme = "system" | "light" | "dark";
type Identity = { id: string; name: string; roles: string[]; isSuperuser: boolean };
type Page = { path: string; fa: string; en: string; keywords: string; icon: LucideIcon; allowed: (caps: AdminCapabilities) => boolean };
type Group = { id: string; fa: string; en: string; pages: Page[] };
type Preferences = { collapsed: boolean; compact: boolean; groups: string[]; pinned: string[]; recent: string[]; theme: Theme };

const groups: Group[] = [
  { id: "overview", fa: "مرکز فرماندهی", en: "Overview", pages: [{ path: "", fa: "داشبورد", en: "Dashboard", keywords: "home overview خانه نمای کلی", icon: LayoutDashboard, allowed: caps => caps.isAdmin }] },
  { id: "information", fa: "مدیریت اطلاعات", en: "Information", pages: [
    { path: "/content", fa: "مدیریت محتوا", en: "Content", keywords: "records اطلاعات فرصت همایش", icon: BookOpen, allowed: caps => caps.canAccessContent },
    { path: "/imports", fa: "ورود گروهی داده‌ها", en: "Imports", keywords: "import upload ورود داده", icon: FileInput, allowed: caps => caps.canUseImports },
  ] },
  { id: "editorial", fa: "تحریریه", en: "Editorial", pages: [
    { path: "/queue", fa: "صف بررسی", en: "Review queue", keywords: "editorial review صف تحریریه", icon: Clock3, allowed: caps => caps.canReview },
    { path: "/inbox", fa: "پیشنهادها و اصلاحات", en: "Inbox", keywords: "suggestions corrections پیشنهاد", icon: Inbox, allowed: caps => caps.canAccessInbox },
  ] },
  { id: "access", fa: "مدیریت دسترسی", en: "Access", pages: [{ path: "/users", fa: "کاربران", en: "Users", keywords: "accounts members اعضا حساب", icon: Users, allowed: caps => caps.isAdmin }] },
  { id: "security", fa: "نظارت و امنیت", en: "Security", pages: [
    { path: "/audit", fa: "گزارش فعالیت‌ها", en: "Audit log", keywords: "activity logs فعالیت", icon: Activity, allowed: caps => caps.isAdmin },
    { path: "/sessions", fa: "نشست‌ها", en: "Sessions", keywords: "security login session امنیت", icon: ShieldCheck, allowed: () => true },
  ] },
  { id: "account", fa: "حساب کاربری", en: "Account", pages: [{ path: "/profile", fa: "پروفایل", en: "Profile", keywords: "account حساب مشخصات", icon: CircleUserRound, allowed: () => true }] },
];
const defaults: Preferences = { collapsed: false, compact: false, groups: groups.map(group => group.id), pinned: [], recent: [], theme: "system" };

function text(lang: Language, fa: string, en: string) { return lang === "fa" ? fa : en; }
function pageHref(lang: Language, page: Page) { return `/${lang}/admin${page.path}`; }
function isPageActive(pathname: string, lang: Language, page: Page) {
  const href = pageHref(lang, page);
  return page.path ? pathname === href || pathname.startsWith(`${href}/`) : pathname.replace(/\/$/, "") === href;
}
function toggleValue(values: string[], value: string) { return values.includes(value) ? values.filter(item => item !== value) : [...values, value]; }
function readPreferences(id: string): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(`gitira-admin-ui:${id}`) || "{}");
    const strings = (input: unknown) => Array.isArray(input) ? input.filter((item): item is string => typeof item === "string") : [];
    return { collapsed: value.collapsed === true, compact: value.compact === true, groups: Array.isArray(value.groups) ? strings(value.groups) : defaults.groups, pinned: strings(value.pinned), recent: strings(value.recent), theme: ["light", "dark", "system"].includes(value.theme) ? value.theme : "system" };
  } catch { return defaults; }
}
function AdminCommandPalette({ open, close, pages, lang, preferences, onTheme }: { open: boolean; close: () => void; pages: Page[]; lang: Language; preferences: Preferences; onTheme: (theme: Theme) => void }) {
  const router = useRouter();
  const input = React.useRef<HTMLInputElement>(null);
  const previousFocus = React.useRef<HTMLElement | null>(null);
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState(0);
  React.useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => input.current?.focus(), 0);
    return () => { window.clearTimeout(timer); previousFocus.current?.focus(); };
  }, [open]);
  const normalized = query.trim().toLocaleLowerCase();
  const results = pages.filter(page => `${page.fa} ${page.en} ${page.keywords}`.toLocaleLowerCase().includes(normalized));
  const themes: { id: Theme; label: string }[] = [{ id: "light", label: text(lang, "پوسته روشن", "Light theme") }, { id: "dark", label: text(lang, "پوسته تاریک", "Dark theme") }, { id: "system", label: text(lang, "پوسته سامانه", "System theme") }];
  const matchingThemes = themes.filter(theme => !normalized || `${theme.label} ${theme.id} theme ظاهر پوسته`.toLocaleLowerCase().includes(normalized));
  const count = results.length + matchingThemes.length;
  function choose(index: number) {
    if (index < results.length) router.push(pageHref(lang, results[index]));
    else if (matchingThemes[index - results.length]) onTheme(matchingThemes[index - results.length].id);
    close();
  }
  if (!open) return null;
  return <div className={styles.overlay} onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
    <div role="dialog" aria-modal="true" aria-label={text(lang, "جست‌وجوی صفحات", "Search pages")} className={styles.palette} onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key === "ArrowDown" && count) { event.preventDefault(); setSelected((selected + 1) % count); }
      if (event.key === "ArrowUp" && count) { event.preventDefault(); setSelected((selected + count - 1) % count); }
      if (event.key === "Enter" && count) { event.preventDefault(); choose(Math.min(selected, count - 1)); }
      if (event.key === "Tab") { event.preventDefault(); input.current?.focus(); }
    }}>
      <div className={styles.paletteInput}><Search size={19} aria-hidden /><input ref={input} value={query} onChange={event => { setQuery(event.target.value); setSelected(0); }} placeholder={text(lang, "جست‌وجوی صفحات و فرمان‌ها...", "Search pages and commands...")} aria-label={text(lang, "جست‌وجو", "Search")} /><button type="button" onClick={close} aria-label={text(lang, "بستن", "Close")}><X size={18} /></button></div>
      <div className={styles.paletteResults}>
        {!normalized && <p className={styles.paletteHint}>{text(lang, "صفحات در دسترس", "Available pages")}</p>}
        {results.map((page, index) => <button key={page.path} type="button" tabIndex={-1} className={`${styles.paletteItem} ${selected === index ? styles.paletteSelected : ""}`} onMouseEnter={() => setSelected(index)} onClick={() => choose(index)}><page.icon size={17} aria-hidden /><span>{page[lang]}</span>{preferences.pinned.includes(page.path) && <Pin size={14} aria-label={text(lang, "نشان‌شده", "Pinned")} />}{preferences.recent.includes(page.path) && <small>{text(lang, "اخیر", "Recent")}</small>}</button>)}
        {matchingThemes.map((theme, index) => <button key={theme.id} type="button" tabIndex={-1} className={`${styles.paletteItem} ${selected === results.length + index ? styles.paletteSelected : ""}`} onMouseEnter={() => setSelected(results.length + index)} onClick={() => choose(results.length + index)}><Monitor size={17} aria-hidden /><span>{theme.label}</span></button>)}
        {!count && <p className={styles.paletteHint}>{text(lang, "نتیجه‌ای پیدا نشد.", "No results found.")}</p>}
      </div><div className={styles.paletteFooter}>{text(lang, "↑ ↓ حرکت · Enter انتخاب · Esc بستن", "↑ ↓ navigate · Enter select · Esc close")}</div>
    </div>
  </div>;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/fa/admin";
  const router = useRouter();
  const lang: Language = pathname.startsWith("/en/") ? "en" : "fa";
  const loginRoute = /\/admin\/login\/?$/.test(pathname);
  const [identity, setIdentity] = React.useState<Identity | null>(null);
  const [gate, setGate] = React.useState<"checking" | "allowed" | "network" | "server" | "denied">("checking");
  const [retry, setRetry] = React.useState(0);
  const [preferences, setPreferences] = React.useState<Preferences>(defaults);
  const [preferencesReady, setPreferencesReady] = React.useState(false);
  const [drawer, setDrawer] = React.useState(false);
  const [palette, setPalette] = React.useState(false);
  const [userMenu, setUserMenu] = React.useState(false);
  const [navSearch, setNavSearch] = React.useState("");
  const drawerButton = React.useRef<HTMLButtonElement>(null);
  const sidebar = React.useRef<HTMLElement>(null);
  const caps = React.useMemo(() => getAdminCapabilities(identity?.roles ?? [], identity?.isSuperuser ?? false), [identity]);
  const availableGroups = React.useMemo(() => groups.map(group => ({ ...group, pages: group.pages.filter(page => page.allowed(caps)) })).filter(group => group.pages.length), [caps]);
  const pages = React.useMemo(() => availableGroups.flatMap(group => group.pages), [availableGroups]);
  const activePage = pages.find(page => isPageActive(pathname, lang, page));
  const activeGroup = availableGroups.find(group => group.pages.includes(activePage as Page));

  React.useEffect(() => {
    if (loginRoute) return;
    let active = true;
    async function verify() {
      if (!isAuthenticated()) { router.replace(`/${lang}/admin/login`); return; }
      try {
        const response = await adminFetch("/auth/me/");
        if (!active) return;
        if (response.status === 401) { clearTokens(); router.replace(`/${lang}/admin/login`); return; }
        if (response.status === 403) { setGate("denied"); return; }
        if (!response.ok) { setGate("server"); return; }
        const data = await response.json();
        if (!active) return;
        const roles = Array.isArray(data.roles) ? data.roles.filter((role: unknown): role is string => typeof role === "string") : [];
        const isSuperuser = data.is_superuser === true;
        if (!getAdminCapabilities(roles, isSuperuser).isStaff) { setGate("denied"); return; }
        if (typeof data.id !== "number" && typeof data.id !== "string") { setGate("server"); return; }
        const name = [data.first_name, data.last_name].filter(value => typeof value === "string" && value.trim()).join(" ") || (typeof data.username === "string" ? data.username : "");
        setIdentity(current => current && current.id === String(data.id) && current.name === name && current.isSuperuser === isSuperuser && JSON.stringify(current.roles) === JSON.stringify(roles) ? current : { id: String(data.id), name, roles, isSuperuser });
        setGate("allowed");
      } catch { if (active) setGate("network"); }
    }
    void verify();
    return () => { active = false; };
  }, [loginRoute, lang, pathname, retry, router]);

  React.useEffect(() => {
    if (!identity) return;
    const frame = requestAnimationFrame(() => { setPreferences(readPreferences(identity.id)); setPreferencesReady(true); });
    return () => cancelAnimationFrame(frame);
  }, [identity]);
  React.useEffect(() => {
    if (!identity || !preferencesReady) return;
    try { localStorage.setItem(`gitira-admin-ui:${identity.id}`, JSON.stringify(preferences)); } catch {}
  }, [identity, preferences, preferencesReady]);
  React.useEffect(() => {
    if (!activePage || !preferencesReady) return;
    const frame = requestAnimationFrame(() => setPreferences(current => current.recent[0] === activePage.path ? current : { ...current, recent: [activePage.path, ...current.recent.filter(path => path !== activePage.path)].slice(0, 5) }));
    return () => cancelAnimationFrame(frame);
  }, [activePage, preferencesReady]);
  React.useEffect(() => {
    if (gate !== "allowed" || !identity || loginRoute || activePage) return;
    router.replace(`/${lang}/admin${caps.landing}`);
  }, [activePage, caps.landing, gate, identity, lang, loginRoute, router]);
  React.useEffect(() => {
    if (loginRoute || gate !== "allowed") return;
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setPalette(true); }
      if (event.key === "Escape") { setDrawer(current => { if (current) drawerButton.current?.focus(); return false; }); setUserMenu(false); }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [gate, loginRoute]);
  React.useEffect(() => {
    if (!drawer) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => sidebar.current?.querySelector<HTMLButtonElement>("button")?.focus());
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !sidebar.current) return;
      const controls = Array.from(sidebar.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])')).filter(element => element.getClientRects().length > 0);
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", trapFocus);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown", trapFocus); document.body.style.overflow = previous; };
  }, [drawer]);

  if (loginRoute) return <>{children}</>;
  if (gate === "checking" || (gate === "allowed" && (!identity || !activePage))) return <main className={pageStyles.loadingContainer} role="status">{text(lang, "در حال بررسی دسترسی مدیر…", "Verifying administrator access…")}</main>;
  if (gate !== "allowed" || !identity) return <main className={styles.gate} dir={lang === "fa" ? "rtl" : "ltr"}><h1>{gate === "denied" ? text(lang, "دسترسی مجاز نیست", "Access denied") : text(lang, "بررسی دسترسی ممکن نشد", "Unable to verify access")}</h1><p>{gate === "network" ? text(lang, "ارتباط با سرور برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.", "The server could not be reached. Check your connection and try again.") : gate === "server" ? text(lang, "سرور در حال حاضر پاسخ مناسب نمی‌دهد. دوباره تلاش کنید.", "The server could not complete the request. Try again.") : text(lang, "این حساب اجازه ورود به پنل مدیریت را ندارد.", "This account cannot access the administration panel.")}</p>{gate !== "denied" && <button type="button" onClick={() => { setGate("checking"); setRetry(value => value + 1); }}>{text(lang, "تلاش دوباره", "Try again")}</button>}<button type="button" onClick={() => { clearTokens(); router.replace(`/${lang}/admin/login`); }}>{text(lang, "بازگشت به ورود", "Return to sign in")}</button></main>;

  const setTheme = (theme: Theme) => setPreferences(current => ({ ...current, theme }));
  const closeDrawer = () => { setDrawer(false); drawerButton.current?.focus(); };
  const filteredGroups = availableGroups.map(group => ({ ...group, pages: group.pages.filter(page => `${page.fa} ${page.en} ${page.keywords}`.toLocaleLowerCase().includes(navSearch.toLocaleLowerCase().trim())) })).filter(group => group.pages.length);
  const pinnedPages = preferences.pinned.map(path => pages.find(page => page.path === path)).filter((page): page is Page => !!page);
  const recentPages = preferences.recent.map(path => pages.find(page => page.path === path)).filter((page): page is Page => !!page);
  const role = identity.isSuperuser ? "Super Admin" : identity.roles.join("، ");
  const renderPage = (page: Page) => <div className={styles.navRow} key={page.path}><Link href={pageHref(lang, page)} title={preferences.collapsed ? page[lang] : undefined} aria-current={isPageActive(pathname, lang, page) ? "page" : undefined} className={`${styles.navLink} ${isPageActive(pathname, lang, page) ? styles.navActive : ""}`} onClick={() => setDrawer(false)}><page.icon size={18} aria-hidden /><span>{page[lang]}</span></Link><button className={styles.pin} type="button" aria-label={`${preferences.pinned.includes(page.path) ? text(lang, "حذف از علاقه‌مندی‌ها", "Unpin") : text(lang, "افزودن به علاقه‌مندی‌ها", "Pin")} ${page[lang]}`} aria-pressed={preferences.pinned.includes(page.path)} onClick={() => setPreferences(current => ({ ...current, pinned: toggleValue(current.pinned, page.path) }))}><Pin size={14} /></button></div>;
  return <AdminAccessProvider value={{ roles: identity.roles, isSuperuser: identity.isSuperuser, caps }}>
    <div className={`${pageStyles.adminLayout} ${styles.shell} ${preferences.collapsed ? styles.collapsed : ""} ${preferences.compact ? styles.compact : ""}`} data-admin-theme={preferences.theme} data-gitira-admin="" dir={lang === "fa" ? "rtl" : "ltr"}>
      {drawer && <button type="button" className={styles.backdrop} aria-label={text(lang, "بستن منو", "Close menu")} onClick={closeDrawer} />}
      <aside ref={sidebar} className={`${styles.sidebar} ${drawer ? styles.drawerOpen : ""}`} aria-label={text(lang, "منوی مدیریت", "Admin menu")}>
        <div className={styles.brand}><span className={styles.brandMark}>G</span><div><strong>{text(lang, "گیتیرا", "Gitira")}</strong><small>{text(lang, "پنل مدیریت", "Administration")}</small></div><button className={styles.mobileClose} type="button" onClick={closeDrawer} aria-label={text(lang, "بستن منو", "Close menu")}><X size={20} /></button></div>
        <div className={styles.sidebarBody}>
          <label className={styles.navSearch}><Search size={17} aria-hidden /><input value={navSearch} onChange={event => setNavSearch(event.target.value)} placeholder={text(lang, "جست‌وجو در منو", "Search menu")} aria-label={text(lang, "جست‌وجو در منو", "Search menu")} /></label>
          {pinnedPages.length > 0 && <section className={styles.navGroup}><p className={styles.groupLabel}>{text(lang, "علاقه‌مندی‌ها", "Pinned")}</p>{pinnedPages.map(renderPage)}</section>}
          <nav aria-label={text(lang, "ناوبری مدیریت", "Admin navigation")}>{filteredGroups.map(group => <section className={styles.navGroup} key={group.id}><button className={styles.groupButton} type="button" aria-expanded={preferences.groups.includes(group.id) || !!navSearch} onClick={() => setPreferences(current => ({ ...current, groups: toggleValue(current.groups, group.id) }))}><span>{group[lang]}</span><ChevronDown size={14} aria-hidden /></button>{(preferences.groups.includes(group.id) || !!navSearch || preferences.collapsed) && group.pages.map(renderPage)}</section>)}</nav>
          {!navSearch && recentPages.length > 0 && <section className={`${styles.navGroup} ${styles.recent}`}><p className={styles.groupLabel}>{text(lang, "صفحات اخیر", "Recent")}</p>{recentPages.map(renderPage)}</section>}
          {navSearch && !filteredGroups.length && <p className={styles.sidebarEmpty}>{text(lang, "صفحه‌ای پیدا نشد.", "No pages found.")}</p>}
        </div><div className={styles.sidebarFooter}><span className={styles.statusDot} /> <span>{text(lang, "محیط مدیریت گیتیرا", "Gitira administration")}</span></div>
      </aside>
      <div className={styles.content}><header className={styles.topbar}>
        <button ref={drawerButton} type="button" className={styles.iconButton} onClick={() => { if (window.matchMedia("(max-width: 900px)").matches) setDrawer(true); else setPreferences(current => ({ ...current, collapsed: !current.collapsed })); }} aria-label={text(lang, "باز یا جمع کردن منو", "Toggle navigation")}><PanelLeft size={19} /></button>
        <div className={styles.breadcrumb} aria-label={text(lang, "مسیر صفحه", "Breadcrumb")}><span>{activeGroup?.[lang]}</span><ChevronRight size={14} aria-hidden /><strong>{activePage?.[lang]}</strong></div>
        <div className={styles.topActions}><button type="button" className={styles.searchButton} aria-label={text(lang, "جست‌وجوی صفحات", "Search pages")} onClick={() => setPalette(true)}><Search size={17} aria-hidden /><span>{text(lang, "جست‌وجوی صفحات", "Search pages")}</span><kbd>Ctrl K</kbd></button><button type="button" className={styles.iconButton} onClick={() => router.push(pathname.replace(/^\/(fa|en)/, lang === "fa" ? "/en" : "/fa"))} aria-label={text(lang, "تغییر زبان به انگلیسی", "Switch to Persian")} title={text(lang, "English", "فارسی")}><Globe2 size={19} /></button><a className={styles.siteLink} href={`/${lang}`} aria-label={text(lang, "مشاهده سایت", "View site")}><ExternalLink size={16} aria-hidden /><span>{text(lang, "مشاهده سایت", "View site")}</span></a><div className={styles.userArea}><button className={styles.userButton} type="button" aria-expanded={userMenu} onClick={() => setUserMenu(value => !value)}><span className={styles.avatar}>{identity.name.trim().slice(0, 1).toLocaleUpperCase() || "G"}</span><span className={styles.userText}><strong>{identity.name}</strong><small>{role}</small></span><ChevronDown size={15} aria-hidden /></button>{userMenu && <div className={styles.userMenu}><Link href={`/${lang}/admin/profile`} onClick={() => setUserMenu(false)}>{text(lang, "مشاهده پروفایل", "Profile")}</Link><Link href={`/${lang}/admin/sessions`} onClick={() => setUserMenu(false)}>{text(lang, "مدیریت نشست‌ها", "Sessions")}</Link><button type="button" onClick={() => setTheme(preferences.theme === "system" ? "light" : preferences.theme === "light" ? "dark" : "system")}>{preferences.theme === "light" ? <Sun size={16} /> : preferences.theme === "dark" ? <Moon size={16} /> : <Monitor size={16} />}{text(lang, "ظاهر", "Theme")}: {preferences.theme === "light" ? text(lang, "روشن", "Light") : preferences.theme === "dark" ? text(lang, "تاریک", "Dark") : text(lang, "سامانه", "System")}</button><button type="button" onClick={() => setPreferences(current => ({ ...current, compact: !current.compact }))}><ChevronsLeft size={16} />{preferences.compact ? text(lang, "نمای معمولی", "Comfortable spacing") : text(lang, "نمای فشرده", "Compact spacing")}</button><button type="button" onClick={() => { clearTokens(); router.replace(`/${lang}/admin/login`); }}><LogOut size={16} />{text(lang, "خروج", "Sign out")}</button></div>}</div></div>
      </header><main className={pageStyles.adminMain}>{children}</main></div>
      <AdminCommandPalette open={palette} close={() => setPalette(false)} pages={pages} lang={lang} preferences={preferences} onTheme={setTheme} />
    </div>
  </AdminAccessProvider>;
}
