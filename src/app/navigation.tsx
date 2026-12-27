"use client";
import { useState, useEffect, useRef, FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUp,
  ArrowUpLeft,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronDown,
  Compass,
  Globe2,
  House,
  Layers,
  LayoutGrid,
  Menu,
  Monitor,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  UserRound,
  X,
  Clock3,
} from "lucide-react";
import { NAV, FOOTER_GROUPS, BOTTOM_LINKS, type NavItem } from "./menu";
import { PUBLIC_LINKS } from "@/lib/content";
import { BRAND } from "@/lib/brand";
import { useAtlas } from "./state";

const BOTTOM_ICONS = [House, Search, Bookmark, CalendarDays, UserRound];
const RECENT_KEY = "atlas-recent";

function Logo({ onClick }: { onClick?: () => void }) {
  const { en } = useAtlas();
  return (
    <Link href={`/${en ? "en" : "fa"}`} className="logo" onClick={onClick} aria-label={en ? BRAND.name.en : BRAND.name.fa}>
      <svg viewBox="0 0 48 48" width="45" height="45" aria-hidden="true">
        <path d="M3 12Q14 13 22 22V43Q14 35 3 34Z" fill="#00a38e" />
        <path d="M9 6Q21 9 25 17L19 16L9 11Z" fill="#13c7af" />
        <path d="M45 12Q34 13 26 22V43Q34 35 45 34Z" fill="currentColor" />
        <path d="M8 22L19 29L34 14" fill="none" stroke="white" strokeWidth="2.2" />
        <circle cx="8" cy="22" r="3" fill="white" />
        <circle cx="34" cy="10" r="5" fill="#00a38e" />
      </svg>
      {en ? BRAND.name.en : BRAND.name.fa}
    </Link>
  );
}

export function Preferences() {
  const { theme, setTheme, t, en } = useAtlas();
  const pathname = usePathname() || "/";
  const other = en ? "fa" : "en";
  const rest = pathname.replace(/^\/(fa|en)(?=\/|$)/, "");
  const href = `/${other}${rest}`;
  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  const themeLabel =
    t("تغییر پوسته|Switch theme") +
    ": " +
    t(
      (
        {
          light: "روشن|Light",
          dark: "تاریک|Dark",
          system: "سیستم|System",
        } as Record<string, string>
      )[theme] || "",
    );
  return (
    <>
      <button
        type="button"
        className="icon"
        aria-label={themeLabel}
        title={themeLabel}
        onClick={() =>
          setTheme(theme === "dark" ? "system" : theme === "system" ? "light" : "dark")
        }
      >
        <Icon />
      </button>
      <a
        className="language"
        href={href}
        hrefLang={other}
        aria-label={en ? "تغییر به فارسی|Switch to Persian" : "Switch to English|تغییر به انگلیسی"}
        onClick={(event) => {
          // Keep the current path, query string and hash when switching language.
          event.currentTarget.href = href + location.search + location.hash;
        }}
      >
        {en ? "فا" : "EN"}
      </a>
    </>
  );
}

function sectionForPath(rest: string | string[]) {
  const path = typeof rest === "string" ? rest : "";
  const group = NAV.find(
    (item) =>
      item.children &&
      item.href !== "" &&
      (path === item.href || path.startsWith(`${item.href}/`)),
  );
  return group?.id || "";
}

function isActiveHref(rest: string, href: string) {
  const path = href.split("?")[0];
  return href === "" ? rest === "" : rest === path || rest.startsWith(`${path}/`);
}

function MobileDrawer({
  rest,
  onClose,
}: {
  rest: string;
  onClose: () => void;
}) {
  const { t, en } = useAtlas();
  const lang = en ? "en" : "fa";
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [section, setSection] = useState(() => sectionForPath(rest));

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.body.classList.add("drawer-open");
    closeRef.current?.focus();
    return () => {
      document.body.classList.remove("drawer-open");
      previous?.focus?.();
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const nodes = Array.from(
      ref.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") || [],
    ).filter((node) => node.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        id="mobile-drawer"
        className="mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={t("فهرست|Menu")}
        onKeyDown={onKeyDown}
      >
        <div className="drawer-head">
          <Logo onClick={onClose} />
          <button
            ref={closeRef}
            type="button"
            className="icon"
            aria-label={t("بستن منو|Close menu")}
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <nav className="drawer-nav" aria-label={t("ناوبری اصلی|Main navigation")}>
          {NAV.map((item) =>
            item.children ? (
              <div className="drawer-group" key={item.id}>
                <button
                  type="button"
                  className="drawer-toggle"
                  aria-expanded={section === item.id}
                  aria-controls={`drawer-${item.id}`}
                  data-active={isActiveHref(rest, item.href) || undefined}
                  onClick={() => setSection(section === item.id ? "" : item.id)}
                >
                  <span>
                    {item.icon === "workspace" && <LayoutGrid size={17} />}
                    {t(item.label)}
                  </span>
                  <ChevronDown size={16} />
                </button>
                {section === item.id && (
                  <div className="drawer-sub" id={`drawer-${item.id}`}>
                    {item.children.map((child) => (
                      <Link
                        key={child.id}
                        href={`/${lang}${child.href}`}
                        onClick={onClose}
                        aria-current={isActiveHref(rest, child.href) ? "page" : undefined}
                      >
                        {t(child.label)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={item.id}
                className="drawer-link"
                href={`/${lang}${item.href}`}
                onClick={onClose}
                aria-current={isActiveHref(rest, item.href) ? "page" : undefined}
              >
                {t(item.label)}
              </Link>
            ),
          )}
        </nav>
        <div className="drawer-tools">
          <Preferences />
        </div>
      </div>
    </div>
  );
}

export function Header() {
  const { t, en } = useAtlas();
  const lang = en ? "en" : "fa";
  const pathname = usePathname() || `/${lang}`;
  const rest = pathname.replace(/^\/(fa|en)(?=\/|$)/, "") || "";
  const [open, setOpen] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const ref = useRef<HTMLElement>(null);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const menus = useRef<Record<string, HTMLDivElement | null>>({});

  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen("");
    setDrawer(false);
  }

  useEffect(() => {
    const outside = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) setOpen("");
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  function openMenu(id: string, focusFirst = false) {
    setOpen(id);
    if (focusFirst) {
      requestAnimationFrame(() => {
        const first = menus.current[id]?.querySelector<HTMLElement>("a");
        first?.focus();
      });
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>, id: string) {
    const links = Array.from(menus.current[id]?.querySelectorAll<HTMLElement>("a") || []);
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen("");
      buttons.current[id]?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      links[(index + 1) % links.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      links[(index - 1 + links.length) % links.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      links[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      links[links.length - 1]?.focus();
    }
  }

  return (
    <>
      <header
        ref={ref}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.stopPropagation();
            buttons.current[open]?.focus();
            setOpen("");
          }
        }}
        onBlur={(event) => {
          if (!ref.current?.contains(event.relatedTarget)) setOpen("");
        }}
      >
        <div className="wrap head">
          <button
            type="button"
            className="hamburger"
            aria-label={t("فهرست|Menu")}
            aria-haspopup="dialog"
            aria-expanded={drawer}
            aria-controls="mobile-drawer"
            onClick={() => setDrawer(true)}
          >
            <Menu />
          </button>
          <Logo />
          <nav aria-label={t("ناوبری اصلی|Main navigation")}>
            {NAV.map((item) =>
              item.children ? (
                <div key={item.id}>
                  <button
                    ref={(node) => {
                      buttons.current[item.id] = node;
                    }}
                    type="button"
                    aria-expanded={open === item.id}
                    aria-haspopup="true"
                    aria-controls={`nav-${item.id}`}
                    data-active={isActiveHref(rest, item.href) || undefined}
                    onClick={() => setOpen(open === item.id ? "" : item.id)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        openMenu(item.id, true);
                      }
                    }}
                  >
                    {item.icon === "workspace" && <LayoutGrid size={17} />}
                    {t(item.label)}
                    <ChevronDown size={15} />
                  </button>
                  {open === item.id && (
                    <div
                      ref={(node) => {
                        menus.current[item.id] = node;
                      }}
                      className="drop"
                      id={`nav-${item.id}`}
                      role="menu"
                      aria-label={t(item.label)}
                      onKeyDown={(event) => onMenuKeyDown(event, item.id)}
                    >
                      {item.children.map((child) => (
                        <Link
                          key={child.id}
                          role="menuitem"
                          href={`/${lang}${child.href}`}
                          onClick={() => setOpen("")}
                          aria-current={isActiveHref(rest, child.href) ? "page" : undefined}
                        >
                          {t(child.label)}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={item.id}
                  href={`/${lang}${item.href}`}
                  aria-current={isActiveHref(rest, item.href) ? "page" : undefined}
                >
                  {t(item.label)}
                </Link>
              ),
            )}
          </nav>
          <div className="tools">
            <Link
              className="icon bell"
              href={`/${lang}/workspace/notifications`}
              aria-label={t("اعلان‌ها|Notifications")}
              title={t("اعلان‌ها|Notifications")}
            >
              <Bell />
            </Link>
            <Preferences />
            <Link className="primary submit" href={`/${lang}/opportunities`}>
              <Compass />
              {t("کاوش فرصت‌ها|Explore")}
            </Link>
          </div>
        </div>
      </header>
      {drawer && (
        <MobileDrawer
          rest={rest}
          onClose={() => setDrawer(false)}
        />
      )}
      <div className="bottom" role="navigation" aria-label={t("ناوبری موبایل|Mobile navigation")}>
        {BOTTOM_LINKS.map((item, index) => {
          const Icon = BOTTOM_ICONS[index];
          return (
            <Link
              key={item.id}
              href={`/${lang}${item.href}`}
              aria-current={isActiveHref(rest, item.href) ? "page" : undefined}
            >
              <Icon />
              {t(item.label)}
            </Link>
          );
        })}
      </div>
    </>
  );
}

const COLLECTION_OPTIONS = [
  { value: "", label: "همه فرصت‌ها|All opportunities" },
  { value: "open", label: "فرصت‌های باز|Open calls" },
  { value: "upcoming", label: "به‌زودی|Upcoming" },
  { value: "rolling", label: "بدون مهلت ثابت|Rolling" },
];

const TYPE_OPTIONS = [
  { value: "", label: "همه انواع|All types" },
  { value: "grants", label: "گرنت‌ها|Grants" },
  { value: "study", label: "فرصت‌های مطالعاتی|Study visits" },
  { value: "fellowships", label: "فلوشیپ‌ها|Fellowships" },
  { value: "phd_postdoc", label: "دکتری و پسادکتری|PhD & postdoc" },
];

function Scope({
  name,
  label,
  options,
  Icon,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  Icon: typeof Globe2;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useAtlas();
  const current = options.find((option) => option.value === value) || options[0];
  return (
    <label className="scope">
      <Icon size={18} />
      {t(current.label)}
      <ChevronDown size={15} />
      <select
        name={name}
        value={value}
        aria-label={t(label)}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option value={option.value} key={option.value}>
            {t(option.label)}
          </option>
        ))}
      </select>
    </label>
  );
}

function loadRecent(): string[] {
  try {
    const own = localStorage.getItem(RECENT_KEY);
    if (own) {
      const parsed = JSON.parse(own);
      if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === "string").slice(0, 8);
    }
    // Preserve recent searches saved by earlier versions in the local data store.
    const legacy = JSON.parse(localStorage.getItem("atlas-data") || "{}");
    if (Array.isArray(legacy.recent)) {
      return legacy.recent.filter((x: unknown) => typeof x === "string").slice(0, 8);
    }
  } catch {
    // Storage unavailable: recent searches simply stay empty.
  }
  return [];
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    // Ignore storage errors; search still navigates to the listings page.
  }
}

export function Finder() {
  const { t, en } = useAtlas();
  const lang = en ? "en" : "fa";
  const router = useRouter();
  const [q, setQ] = useState("");
  const [collection, setCollection] = useState("");
  const [type, setType] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const [index, select] = useState(-1);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setRecent(loadRecent()));
    return () => cancelAnimationFrame(frame);
  }, []);

  const term = q.trim();
  const options = [
    ...recent.map((value) => ({ value, label: value, history: true })),
    ...(term ? [{ value: term, label: term, history: false }] : []),
  ];

  function go(termValue: string) {
    const params = new URLSearchParams();
    const cleaned = termValue.trim();
    if (cleaned) params.set("q", cleaned);
    if (type) params.set("type", type);
    if (collection) params.set("collection_type", collection);
    if (cleaned) {
      const next = [cleaned, ...recent.filter((item) => item !== cleaned)].slice(0, 8);
      setRecent(next);
      saveRecent(next);
    }
    setShown(false);
    select(-1);
    const query = params.toString();
    router.push(`/${lang}/opportunities${query ? `?${query}` : ""}`);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    go(shown && index >= 0 && options[index] ? options[index].value : q);
  }

  function removeRecent(value: string) {
    const next = recent.filter((item) => item !== value);
    setRecent(next);
    saveRecent(next);
    select(-1);
  }

  const hint = t(
    "موضوع، عنوان طرح، نام حامی یا شناسه فراخوان|Topic, project title, sponsor or call ID",
  );

  return (
    <form
      onSubmit={submit}
      action={`/${lang}/opportunities`}
      method="get"
      role="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setShown(false);
      }}
    >
      <div className="searchbox">
        <input
          id="search"
          name="q"
          autoComplete="off"
          role="combobox"
          aria-expanded={shown && options.length > 0}
          aria-controls="matches"
          aria-autocomplete="list"
          aria-activedescendant={
            shown && options[index] ? "opt" + index : undefined
          }
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setShown(true);
            select(-1);
          }}
          onFocus={() => setShown(true)}
          onClick={() => setShown(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setShown(false);
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (!options.length) return;
              event.preventDefault();
              setShown(true);
              select(
                (index + (event.key === "ArrowDown" ? 1 : options.length - 1)) %
                  Math.max(1, options.length),
              );
            }
          }}
          aria-label={hint}
          placeholder={hint}
        />
        {!q && <kbd aria-hidden="true" dir="ltr">Ctrl / ⌘ K</kbd>}
        {q && (
          <button
            type="button"
            aria-label={t("پاک کردن|Clear")}
            onClick={() => {
              setQ("");
              select(-1);
            }}
          >
            <X />
          </button>
        )}
        <button className="primary" type="submit">
          <Search />
          {t("جست‌وجو|Search")}
        </button>
        {shown && options.length > 0 && (
          <div className="suggest">
            <div role="listbox" id="matches" aria-label={t("پیشنهادها|Suggestions")}>
              {options.map((option, i) => (
                <div
                  role="option"
                  key={`${option.history ? "recent" : "query"}-${option.value}-${i}`}
                  id={"opt" + i}
                  aria-selected={i === index}
                >
                  {i === 0 && option.history && (
                    <small>{t("جست‌وجوهای اخیر|Recent searches")}</small>
                  )}
                  {i === recent.length && (
                    <small>{t("جست‌وجو در فرصت‌های منتشرشده|Search published opportunities")}</small>
                  )}
                  <div className="line">
                    <button type="button" onClick={() => go(option.value)}>
                      {option.history ? <Clock3 /> : <Search />}
                      {option.history ? option.label : `${t("جست‌وجو برای")} «${option.label}»`}
                    </button>
                    {option.history && (
                      <button
                        type="button"
                        aria-label={t("حذف|Remove")}
                        onClick={() => removeRecent(option.value)}
                      >
                        <X />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {recent.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRecent([]);
                  saveRecent([]);
                }}
              >
                {t("پاک کردن تاریخچه|Clear history")}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="filters">
        <Scope
          name="collection_type"
          label="وضعیت|Status"
          value={collection}
          options={COLLECTION_OPTIONS}
          Icon={Globe2}
          onChange={setCollection}
        />
        <Scope
          name="type"
          label="نوع فرصت|Opportunity type"
          value={type}
          options={TYPE_OPTIONS}
          Icon={Layers}
          onChange={setType}
        />
        <Link href={`/${lang}/opportunities/advanced`}>
          <SlidersHorizontal size={17} />
          {t("جست‌وجوی پیشرفته|Advanced search")}
        </Link>
      </div>
    </form>
  );
}

export { HeroGlobe as Globe } from "./world";

export function Arrow() {
  return useAtlas().en ? <ArrowRight /> : <ArrowLeft />;
}

const GOAL_HREFS = [
  "/opportunities?type=calls",
  "/opportunities?type=grants",
  "/opportunities?type=phd_postdoc",
  "/opportunities/advanced?opportunity_type=research_partner",
  "/opportunities/advanced?opportunity_type=postdoc",
  "/opportunities/advanced?opportunity_type=visiting_fellowship",
  "/opportunities/advanced?opportunity_type=lab_equipment",
  "/needs",
  "/opportunities/advanced?opportunity_type=innovation_challenge",
  "/opportunities/advanced?opportunity_type=international_collaboration",
];

export function Goals() {
  const { t, en } = useAtlas();
  const lang = en ? "en" : "fa";
  const [all, expand] = useState(false);
  return (
    <section id="goals">
      <div className="line">
        <h2>{t("به دنبال چه فرصتی هستید؟|What are you looking for?")}</h2>
        <button
          type="button"
          className="more"
          aria-expanded={all}
          onClick={() => expand(!all)}
        >
          {t(all ? "نمایش کمتر|Show less" : "مشاهده همه اهداف|All goals")}
          <Arrow />
        </button>
      </div>
      <div className="goalgrid">
        {GOALS_LIST.slice(0, all ? 10 : 5).map((g, i) => {
          const art = ["0", "1", "2", "3", "4", "goal-flight", "goal-lab", "goal-idea", "goal-cup", "5"];
          return (
            <Link className="goal" key={g} href={`/${lang}${GOAL_HREFS[i]}`}>
              <ArrowUpLeft />
              <Image src={`/${art[i]}.webp`} unoptimized width={100} height={92} alt="" />
              {t(g)}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const GOALS_LIST = [
  "اجرای پروژه سفارشی|Commissioned project",
  "تأمین مالی ایده پژوهشی خودم|Fund my research idea",
  "حمایت از پایان‌نامه و رساله|Thesis funding",
  "یافتن شریک پژوهشی|Find a research partner",
  "فرصت پسادکتری|Postdoctoral fellowship",
  "فرصت مطالعاتی|Visiting fellowship",
  "دسترسی به تجهیزات و زیرساخت|Research facilities",
  "یافتن موضوع پژوهشی|Find a research topic",
  "شرکت در چالش نوآوری|Innovation challenge",
  "پژوهش مشترک بین‌المللی|International research",
];

export function Footer() {
  const { t, en, today } = useAtlas();
  const lang = en ? "en" : "fa";
  return (
    <footer>
      <div className="wrap">
        <div className="foot">
          <div>
            <Logo />
            <p>
              {t(
                "اطلس کشف و مقایسه فرصت‌های پژوهشی ایران و جهان|Discover and compare research opportunities worldwide.",
              )}
            </p>
            <div className="tools">
              <Preferences />
            </div>
          </div>
          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <strong>{t(group.title)}</strong>
              {group.links.map((item) => (
                <Link key={item.id} href={`/${lang}${item.href}`}>
                  {t(item.label)}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <nav className="foot-public" aria-label={t("صفحات عمومی|Public pages")}>
          {PUBLIC_LINKS.map((item) => (
            <Link key={item.href} href={`/${lang}${item.href}`}>
              {t(`${item.label.fa}|${item.label.en}`)}
            </Link>
          ))}
        </nav>
        <div className="line">
          <small>
            ©{" "}
            {en
              ? today.slice(0, 4)
              : new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(
                  new Date(today),
                )}{" "}
            {en ? BRAND.name.en : BRAND.name.fa}
          </small>
          <a href="#main">
            {t("بازگشت به بالا|Back to top")}
            <ArrowUp />
          </a>
        </div>
      </div>
    </footer>
  );
}

export type { NavItem };
