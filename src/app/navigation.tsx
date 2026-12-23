"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import Image from "next/image";
import {
  ArrowUp,
  ArrowUpLeft,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  CalendarDays,
  ChevronDown,
  Globe2,
  House,
  Menu,
  Monitor,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  UserRound,
  X,
  Clock3,
  LayoutGrid,
  Layers,
} from "lucide-react";
import {
  goals,
  sets,
  scopes,
  normalize,
  subs,
  countries,
  orgs,
  Filters,
} from "./catalog";
import { useAtlas } from "./state";
export const links: Record<string, string> = {
  home: "صفحه اصلی|Home",
  results: "کشف فرصت‌ها|Discover opportunities",
  needs: "نیازهای پژوهشی|Research needs",
  org: "حامیان و سازمان‌ها|Sponsors",
  country: "کشورها|Countries",
  field: "رشته‌های پژوهشی|Research fields",
  program: "برنامه‌های حمایتی|Funding programs",
  guide: "راهنما|Guide",
  method: "روش بررسی|Methodology",
  sources: "منابع و پوشش|Sources & coverage",
  compare: "مقایسه فرصت‌ها|Compare",
  watch: "دیده‌بان من|My watchlist",
  saved: "ذخیره‌شده‌ها|Saved",
  folder: "پوشه‌های شخصی|Folders",
  searches: "جست‌وجوهای ذخیره‌شده|Saved searches",
  planner: "برنامه‌ریز|Planner",
  calendar: "تقویم|Calendar",
  alerts: "اعلان‌ها|Notifications",
  history: "تاریخچه فعالیت|Activity",
  profile: "پروفایل|Profile",
  settings: "تنظیمات|Settings",
  submit: "ثبت فراخوان|Add a call",
  link: "پیشنهاد لینک|Suggest a link",
  source: "معرفی منبع|Suggest a source",
  report: "گزارش اصلاح اطلاعات|Report an issue",
  about: "درباره ما|About",
  contact: "تماس با ما|Contact",
  faq: "پرسش‌های متداول|FAQ",
  privacy: "حریم خصوصی|Privacy",
  terms: "شرایط استفاده|Terms",
  access: "دسترس‌پذیری|Accessibility",
  local: "مدیریت داده‌های محلی|Local data",
  advanced: "جست‌وجوی پیشرفته|Advanced search",
  globe: "کاوش سه‌بعدی جهان پژوهش|Explore the world in 3D",
  create: "ساخت دیده‌بان|Create watch",
  explore: "کاوش|Explore",
  desk: "میز کار من|Workspace",
  resources: "منابع|Resources",
  menu: "فهرست|Menu",
  search: "جست‌وجو|Search",
};
const explore = [
    "results",
    "needs",
    "org",
    "country",
    "field",
    "program",
    "compare",
  ],
  desk = [
    "watch",
    "saved",
    "folder",
    "searches",
    "planner",
    "calendar",
    "alerts",
    "history",
    "profile",
    "settings",
  ],
  resources = ["sources", "method", "guide", "faq"];
function Logo() {
  const { t } = useAtlas();
  return (
    <a href="#home" className="logo">
      <svg viewBox="0 0 48 48" width="45" height="45" aria-hidden="true">
        <path d="M3 12Q14 13 22 22V43Q14 35 3 34Z" fill="#00a38e" />
        <path d="M9 6Q21 9 25 17L19 16L9 11Z" fill="#13c7af" />
        <path d="M45 12Q34 13 26 22V43Q34 35 45 34Z" fill="currentColor" />
        <path
          d="M8 22L19 29L34 14"
          fill="none"
          stroke="white"
          strokeWidth="2.2"
        />
        <circle cx="8" cy="22" r="3" fill="white" />
        <circle cx="34" cy="10" r="5" fill="#00a38e" />
      </svg>
      {t("پژوه‌نما|PajouhNama")}
    </a>
  );
}
export function NavLink({ id, close }: { id: string; close?: () => void }) {
  const { t, open, run } = useAtlas(),
    label = t(links[id]);
  return [
    "home",
    "results",
    "field",
    "country",
    "org",
    "guide",
    "method",
  ].includes(id) ? (
    <a href={"#" + id} onClick={close}>
      {label}
    </a>
  ) : (
    <button
      onClick={() => {
        close?.();
        if (["needs", "program", "saved"].includes(id))
          run({ tab: id === "saved" ? "14" : id === "needs" ? "10" : "5" });
        else open(id);
      }}
    >
      {label}
    </button>
  );
}
export function Preferences() {
  const { theme, setTheme, t, en, query } = useAtlas(),
    Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  const label =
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
  const params = new URLSearchParams(query);
  return (
    <>
      <button
        className="icon"
        aria-label={label}
        title={label}
        onClick={() =>
          setTheme(
            theme === "dark" ? "system" : theme === "system" ? "light" : "dark",
          )
        }
      >
        <Icon />
      </button>
      <a
        className="language"
        href={(en ? "/fa" : "/en") + (params.size ? "?" + params : "")}
        onClick={(e) => {
          e.currentTarget.href =
            (en ? "/fa" : "/en") + location.search + location.hash;
        }}
      >
        {en ? "فا" : "EN"}
      </a>
    </>
  );
}
export function Header() {
  const { t, unread, open, num, run } = useAtlas(),
    [menu, set] = useState(""),
    ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const outside = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) set("");
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    <>
      <header
        ref={ref}
        onKeyDown={(e) => {
          if (e.key === "Escape") set("");
        }}
        onBlur={(e) => {
          if (!ref.current?.contains(e.relatedTarget)) set("");
        }}
      >
        <div className="wrap head">
          <button
            className="hamburger"
            aria-label={t(links.menu)}
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
          <Logo />
          <nav>
            <NavLink id="home" close={() => set("")} />
            {Object.entries({ explore, desk, resources }).map(([k, list]) => (
              <div key={k}>
                <button
                  aria-expanded={menu === k}
                  onClick={() => set(menu === k ? "" : k)}
                >
                  {k === "desk" && <LayoutGrid size={17} />}
                  {t(links[k])}
                  <ChevronDown size={15} />
                </button>
                {menu === k && (
                  <div className="drop">
                    {list.map((id) => (
                      <NavLink key={id} id={id} close={() => set("")} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="tools">
            <button
              className="icon bell"
              aria-label={`${t(links.alerts)} ${num(unread)}`}
              onClick={() => open("alerts")}
            >
              <Bell />
              {unread > 0 && <small>{num(unread)}</small>}
            </button>
            <Preferences />
            <button className="primary submit" onClick={() => open("submit")}>
              <Plus />
              {t(links.submit)}
            </button>
          </div>
        </div>
      </header>
      <div className="bottom">
        {[House, Search, Bookmark, CalendarDays, UserRound].map((I, i) => (
          <button
            key={i}
            onClick={() => {
              if (i === 2) run({ tab: "14" });
              else if (i > 2) open(i === 3 ? "planner" : "profile");
              else {
                location.hash = i ? "search" : "home";
                if (i) document.getElementById("search")?.focus();
              }
            }}
          >
            <I />
            {t(
              [
                "خانه|Home",
                "جست‌وجو|Search",
                "ذخیره‌ها|Saved",
                links.planner,
                "حساب من|Account",
              ][i],
            )}
          </button>
        ))}
      </div>
    </>
  );
}
export function MobileMenu() {
  const { open } = useAtlas();
  return (
    <div className="mobileMenu">
      {[...explore, "submit", ...desk, ...resources].map((id) => (
        <NavLink key={id} id={id} close={() => open("")} />
      ))}
    </div>
  );
}
function Scope({
  id,
  options,
  Icon,
  value,
  onChange,
}: {
  id: string;
  options: string[];
  Icon: typeof Globe2;
  value: string;
  onChange: (s: string) => void;
}) {
  const { t } = useAtlas();
  return (
    <label className="scope">
      <Icon size={18} />
      {t(options[+value] || options[0])}
      <ChevronDown size={15} />
      <select
        value={value}
        aria-label={t(id)}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((v, i) => (
          <option value={String(i)} key={v}>
            {t(v)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Finder() {
  const { query } = useAtlas();
  return <SearchForm key={JSON.stringify(query)} />;
}
function SearchForm() {
  const { t, en, query, run, items, open, data, update, setDraft } = useAtlas(),
    [draft, set] = useState<Filters>(query),
    [shown, show] = useState(false),
    [index, select] = useState(-1),
    [term, debounce] = useState("");
  const q = draft.q || "";
  useEffect(() => {
    const id = setTimeout(() => debounce(normalize(q)), 130);
    return () => clearTimeout(id);
  }, [q]);
  const suggestions = [
      ...subs,
      ...countries,
      ...orgs,
      ...items.map((i) => i.title),
      ...items.map((i) => i.id),
    ]
      .filter((x) => normalize(x).includes(term))
      .slice(0, 5),
    recent = term ? [] : data.recent.slice(0, 4),
    options = [
      ...recent,
      ...suggestions.map(
        (x) =>
          x.split("|").find((s) => normalize(s).includes(term) && !!term) ||
          t(x),
      ),
    ];
  function submit(text: string) {
    run({ ...draft, q: text, tab: "", all: "1" }, true);
    show(false);
    select(-1);
  }
  function search(e: FormEvent) {
    e.preventDefault();
    submit(shown && options[index] ? options[index] : q);
  }
  const hint = t(
    "موضوع، عنوان طرح، نام حامی یا شناسه فراخوان|Topic, project title, sponsor or call ID",
  );
  return (
    <form
      onSubmit={search}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
    >
      <div className="searchbox">
        <input
          id="search"
          autoComplete="off"
          role="combobox"
          aria-expanded={shown}
          aria-controls="matches"
          aria-autocomplete="list"
          aria-activedescendant={
            shown && options[index] ? "opt" + index : undefined
          }
          value={q}
          onChange={(e) => {
            set({ ...draft, q: e.target.value });
            show(true);
            select(-1);
          }}
          onFocus={() => show(true)}
          onClick={() => show(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") show(false);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show(true);
              select(
                (index + (e.key === "ArrowDown" ? 1 : options.length - 1)) %
                  Math.max(1, options.length),
              );
            }
          }}
          aria-label={hint}
          placeholder={hint}
          aria-keyshortcuts="Control+k Meta+k"
        />
        {!q && <kbd aria-hidden="true" dir="ltr">Ctrl / ⌘ K</kbd>}
        {q && (
          <button
            type="button"
            aria-label={t("پاک کردن|Clear")}
            onClick={() => set({ ...draft, q: "" })}
          >
            <X />
          </button>
        )}
        <button className="primary">
          <Search />
          {t(links.search)}
        </button>
        {shown && (
          <div className="suggest">
            <div
              role="listbox"
              id="matches"
              aria-label={t("پیشنهادها|Suggestions")}
            >
              {options.map((x, i) => (
                <div
                  role="option"
                  key={i}
                  id={"opt" + i}
                  aria-selected={i === index}
                >
                  {i === 0 && !!recent.length && (
                    <small>{t("جست‌وجوهای اخیر|Recent searches")}</small>
                  )}
                  {i === recent.length && (
                    <small>
                      {t(
                        term
                          ? "پیشنهادهای مرتبط|Related"
                          : "نمونه‌های جست‌وجو|Try these",
                      )}
                    </small>
                  )}
                  <div className="line">
                    <button type="button" onClick={() => submit(x)}>
                      {i < recent.length ? <Clock3 /> : <Search />}
                      {suggestions[i - recent.length]?.replace("|", " · ") || x}
                    </button>
                    {i < recent.length && (
                      <button
                        type="button"
                        aria-label={t("حذف|Remove")}
                        onClick={() =>
                          update({ recent: data.recent.filter((a) => a !== x) })
                        }
                      >
                        <X />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {!options.length && t("پیشنهادی نیست|No suggestions")}
            {!!recent.length && (
              <button type="button" onClick={() => update({ recent: [] })}>
                {t("پاک کردن تاریخچه|Clear history")}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="filters">
        <Scope
          id="محدوده|Region"
          value={draft.scope || "0"}
          options={scopes}
          Icon={Globe2}
          onChange={(scope) => set({ ...draft, scope })}
        />
        <Scope
          id="مجموعه|Collection"
          value={draft.set || "0"}
          options={sets}
          Icon={Layers}
          onChange={(v) => set({ ...draft, set: v })}
        />
        <button
          type="button"
          onClick={() => {
            show(false);
            setDraft(draft);
            open("advanced");
          }}
        >
          <SlidersHorizontal size={17} />
          {t(links.advanced)}
        </button>
      </div>
      <div className="atlas-source">
        <span>{t('جست‌وجوی بالا در فهرست نمونه است.|Search above uses sample data.')}</span>
        <a href={`/${en ? 'en' : 'fa'}/opportunities?q=${encodeURIComponent(q.trim())}`}>
          {t('جست‌وجوی همین عبارت در سامانه|Search published listings')}
        </a>
      </div>
    </form>
  );
}
export { HeroGlobe as Globe } from "./world";
export function Arrow() {
  return useAtlas().en ? <ArrowRight /> : <ArrowLeft />;
}
export function Goals() {
  const { t, query, run } = useAtlas(),
    [all, expand] = useState(false);
  return (
    <section id="goals">
      <div className="line">
        <h2>{t("به دنبال چه فرصتی هستید؟|What are you looking for?")}</h2>
        <button
          className="more"
          aria-expanded={all}
          onClick={() => expand(!all)}
        >
          {t(all ? "نمایش کمتر|Show less" : "مشاهده همه اهداف|All goals")}
          <Arrow />
        </button>
      </div>
      <div className="goalgrid">
        {goals.slice(0, all ? 10 : 5).map((g, i) => {
          const art = ["0", "1", "2", "3", "4", "goal-flight", "goal-lab", "goal-idea", "goal-cup", "5"];
          return (
            <button
              className="goal"
              aria-pressed={query.goal === String(i)}
              key={g}
              onClick={() =>
                run(
                  query.goal === String(i) ? {} : { goal: String(i), all: "1" },
                )
              }
            >
              <ArrowUpLeft />
              <Image src={`/${art[i]}.webp`} unoptimized width={100} height={92} alt="" />
              {t(g)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
export function Footer() {
  const { t, today, en } = useAtlas();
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
          {[
            explore.slice(0, 6),
            ["watch", ...resources],
            ["submit", "link", "source", "report", "about", "contact"],
            ["privacy", "terms", "access", "local"],
          ].map((list, i) => (
            <div key={i}>
              <strong>
                {t(
                  [
                    "کاوش|Explore",
                    "خدمات|Services",
                    "همکاری|Contribute",
                    "سیاست‌ها|Policies",
                  ][i],
                )}
              </strong>
              {list.map((k) => (
                <NavLink key={k} id={k} />
              ))}
            </div>
          ))}
        </div>
        <div className="line">
          <small>
            ©{" "}
            {en
              ? today.slice(0, 4)
              : new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(
                  new Date(today),
                )}{" "}
            {t(
              "پژوه‌نما • داده‌های آزمایشی با پوشش محدود|PajouhNama • Limited demo data",
            )}
          </small>
          <a href="#home">
            {t("بازگشت به بالا|Back to top")}
            <ArrowUp />
          </a>
        </div>
      </div>
    </footer>
  );
}
