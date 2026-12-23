"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Microscope,
  Loader2,
  Loader3,
  SearchSlash,
  X,
  ArrowLeft,
  ChevronDown,
  Clock,
  Calendar,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  Menu,
  LogOut,
  Bookmark,
  Grid,
  List,
  Search2,
} from "lucide-react";
import { useAtlas } from "@/app/[lang]/state";
import { Item, Filters, catalog, filter, unique, digits, day, tr } from "@/app/[lang]/catalog";
import { OpportunityFacetsView } from "@/app/[lang]/api";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Suspense } from "react";

export function SearchPage() {
  const { t, results, query, run, open, num, data, visit, ready, setDraft } = useAtlas();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [localParams, setLocalParams] = useState<Filters>({});
  const [hasRan, setHasRan] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize from URL search params
  useEffect(() => {
    const q = params.get("q") || "";
    const part = params.get("part") || "";
    const org = params.get("org") || "";
    const goal = params.get("goal") || "";
    const country = params.get("country") || "";
    const field = params.get("field") || "";
    const sub = params.get("sub") || "";
    const who = params.get("who") || "";
    const status = params.get("status") || "";
    const min = params.get("min") || "";
    const max = params.get("max") || "";
    const from = params.get("from") || "";
    const to = params.get("to") || "";
    const scope = params.get("scope") || "";
    const set = params.get("set") || "";

    setLocalParams({
      q,
      part,
      org,
      goal,
      country,
      field,
      sub,
      who,
      status,
      min,
      max,
      from,
      to,
      scope,
      set,
    });
  }, [params]);

  // Save search to URL
  useEffect(() => {
    const searchParams = new URLSearchParams();
    if (localParams.q) searchParams.set("q", localParams.q);
    if (localParams.part) searchParams.set("part", localParams.part);
    if (localParams.org) searchParams.set("org", localParams.org);
    if (localParams.goal) searchParams.set("goal", localParams.goal);
    if (localParams.country) searchParams.set("country", localParams.country);
    if (localParams.field) searchParams.set("field", localParams.field);
    if (localParams.sub) searchParams.set("sub", localParams.sub);
    if (localParams.who) searchParams.set("who", localParams.who);
    if (localParams.status) searchParams.set("status", localParams.status);
    if (localParams.min) searchParams.set("min", localParams.min);
    if (localParams.max) searchParams.set("max", localParams.max);
    if (localParams.from) searchParams.set("from", localParams.from);
    if (localParams.to) searchParams.set("to", localParams.to);
    if (localParams.scope) searchParams.set("scope", localParams.scope);
    if (localParams.set) searchParams.set("set", localParams.set);
    const newParams = { ...Object.fromEntries(searchParams.entries()) };
    // Remove empty values
    Object.keys(newParams).forEach(
      (key) => newParams[key] === "" && delete newParams[key]
    );
    // Update URL without re-rendering
    const url = new URL(window.location.href);
    Object.keys(newParams).forEach(
      (key) => url.searchParams.set(key, newParams[key])
    );
    Object.keys(url.searchParams).forEach(
      (key) => !newParams[key] && url.searchParams.delete(key)
    );
    window.history.replaceState({}, "", url);
  }, [localParams]);

  // Run search when localParams changes
  useEffect(() => {
    setHasRan(true);
  }, [localParams.q]);

  // Debounced search
  useEffect(() => {
    if (!localParams.q) return;
    const timeout = setTimeout(() => {
      run({ ...localParams, tab: Number(query.tab || 0) });
    }, 300);
    return () => clearTimeout(timeout);
  }, [localParams.q, run]);

  // Close advanced on escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowAdvanced(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const handleRun = useCallback(
    (params: Filters) => {
      setLocalParams(params);
      setHasRan(true);
    },
    [setLocalParams]
  );

  const handleToggleAdvanced = useCallback(() => setShowAdvanced((s) => !s), []);

  const handleSaveSearch = useCallback(() => {
    setIsSaving(true);
    // Save to atlas state
    setDraft(query);
    setIsSaving(false);
  }, [query, setDraft]);

  // Format number with Persian digits
  const formatDigits = (num: number) =>
    num.toString().replace(/\d/g, (d) => String(d.charCodeAt(0) % 16));

  return (
    <Suspense fallback>
      <div className="min-h-screen bg-background p-4 md:p-6">
        <Header />
        <main className="max-w-7xl mx-auto">
          {/* Search Header */}
          <header className="mb-6 md:mb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">
              <Search className="w-6 h-6 md:w-8 md:h-8 text-foreground" />
              <h1 className="text-xl md:text-2xl font-bold">{t("نتایج جست‌وجو|Search results")}</h1>
              {query.q && (
                <button
                  onClick={() => setLocalParams({ ...localParams, q: "" })}
                  className="ml-3 hover:bg-muted/50 p-2 rounded"
                  title="پاک کردن جستجو|Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </header>

          {/* Search Form */}
          <section className="mb-6 rounded-border border-border bg-background/50 p-4 md:p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const searchInput = (e.target as HTMLFormElement).querySelector(
                  'input[name="q"]'
                ) as HTMLInputElement;
                if (searchInput?.value) {
                  setLocalParams({ q: searchInput.value, ...localParams });
                }
              }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t("کلمه کلیدی|Keyword")}
                  <input
                    name="q"
                    type="text"
                    value={localParams.q || ""}
                    onChange={(e) =>
                      setLocalParams({ ...localParams, q: e.target.value })
                    }
                    className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    placeholder="جستجو کنید…Search…"
                  />
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {t("فلتر سازمان|Organization filter")}
                  <select
                    value={localParams.org || ""}
                    onChange={(e) =>
                      setLocalParams({ ...localParams, org: e.target.value })
                    }
                    className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                  >
                    <option value="">{t("تمام سازمان‌ها|All organizations")}</option>
                    {orgs.map((org, i) => (
                      <option key={i} value={String(i)}>
                        {tr(org)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {t("هدف recherche|Research goal")}
                  <select
                    value={localParams.goal || ""}
                    onChange={(e) =>
                      setLocalParams({ ...localParams, goal: e.target.value })
                    }
                    className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                  >
                    <option value="">{t("تمام اهداف|All goals")}</option>
                    {goals.map((goal, i) => (
                      <option key={i} value={String(i)}>
                        {tr(goal)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </form>
          </section>

          {/* Advanced Filters */}
          {showAdvanced && (
            <section className="rounded-border border-border bg-background/50 p-4 md:p-6 mb-6">
              <button
                onClick={handleToggleAdvanced}
                className="absolute right-4 top-4 hover:bg-muted/50 p-2 rounded transition-colors"
                title="بستن فیلترهای پیشرفته|Close advanced filters"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("کشور|Country")}
                    <select
                      value={localParams.country || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, country: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    >
                      <option value="">{t("تمام کشور‌ها|All countries")}</option>
                      {countries.map((country, i) => (
                        <option key={i} value={String(i)}>
                          {tr(country)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("حوزه علمی|Scientific field")}
                    <select
                      value={localParams.field || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, field: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    >
                      <option value="">{t("تمام حوزه‌ها|All fields")}</option>
                      {fields.map((field, i) => (
                        <option key={i} value={String(i)}>
                          {tr(field)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("مقطع|Level")}
                    <select
                      value={localParams.sub || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, sub: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    >
                      <option value="">{t("تمام مقاطع|All levels")}</option>
                      {subs.map((sub, i) => (
                        <option key={i} value={String(i)}>
                          {tr(sub)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("وضعیت|Status")}
                    <select
                      value={localParams.status || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, status: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    >
                      <option value="">{t("تمام وضعیت‌ها|All statuses")}</option>
                      {statuses.map((status, i) => (
                        <option key={i} value={String(i)}>
                          {tr(status)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("بودجهMinimum|Min budget")}
                    <input
                      type="number"
                      value={localParams.min || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, min: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                      placeholder="0"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("بودجهMaximum|Max budget")}
                    <input
                      type="number"
                      value={localParams.max || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, max: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus-ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("تاریخ شروع|Start date")}
                    <input
                      type="date"
                      value={localParams.from || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, from: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("تاریخ پایان|End date")}
                    <input
                      type="date"
                      value={localParams.to || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, to: e.target.value })
                      }
                      className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={handleToggleAdvanced}
                  className="flex-1 bg-primary text-primary-foreground rounded px-4 py-2"
                >
                  {t("بستن|Close")}
                </button>
                <button
                  type="button"
                  onClick={() => run({ ...localParams, set: "1" })}
                  className="flex-1 bg-secondary text-secondary-foreground rounded px-4 py-2"
                >
                  {t("ذخیره جست‌وجو|Save search")}
                </button>
              </div>
            </section>
          )}

          {/* Results or Empty State */}
          <section className="pt-6">
            {hasRan && !results.length && (
              <div className="empty-state py-12 text-center">
                <Search2 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <h2>{t("فرصتتی با این شرایط یافت نشد.|No matching opportunities.")}</h2>
                <p className="mt-2 text-muted-foreground">
                  {t("لطفاً فرمول جستجو را باز کنید|Try expanding the search formula")}
                </p>
                <button
                  onClick={() => setShowAdvanced(true)}
                  className="mt-4 btn"
                >
                  {t("فیلترهای پیشرفته|Advanced filters")}
                </button>
              </div>
            )}

            {ready && results.length > 0 && (
              <div className="grid">
                {/* Grid view */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {results.map((item, index) => (
                    <Article key={item.id} item={item} index={index} t={t} />
                  ))}
                </div>

                {/* Pagination */}
                {results.length > 12 && (
                  <nav className="mt-6">
                    <div className="flex justify-center">
                      <button
                        onClick={() => run({ ...localParams, tab: Number(query.tab || 0) })}
                        className="rounded border border-border px-4 py-2 hover:bg-muted/50"
                      >
                        {t("بارگذاری المزيد|Load more")}
                      </button>
                    </div>
                  </nav>
                )}
              </div>
            )}

            {/* Loading state */}
            {!ready && results.length === 0 && (
              <div className="empty-state py-12 text-center">
                <Loader2 className="w-16 h-16 mx-auto mb-4 animate-spin opacity-50" />
                <p>{t("در حال بارگذاری|Loading...")}</p>
              </div>
            )}
          </section>
        </main>
      </div>
    </Suspense>
  );
}

function Header() {
  const { lang } = useAtlas();
  return (
    <header className="border-b border-border bg-background/50 sticky top-0 z-20 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <NavLink to="/" className="hover:text-foreground transition-colors">
            {lang === "fa" ? "خانه" : "Home"}
          </NavLink>
          <span className="text-sm text-muted-foreground">
            {lang === "fa" ? "Pajoohesh" : "Pajoohesh"}
          </span>
        </div>
        <div className="flex items-center gap-4">
          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => open("profile")}
              className="flex items-center gap-2 text-sm hover:text-foreground transition-colors"
            >
              <Bookmark className="w-4 h-4" />
              {t(" profil کاربری|User profile")}
            </button>
          </div>
          < NavLink to="/fa/login" className="text-sm hover:text-foreground transition-colors">
            {t(" ورود|Sign in")}
          </NavLink>
        </div>
      </div>
    </header>
  );
}

function Article({ item, index, t }: { item: Item; index: number; t: any }) {
  const { num, visit, en } = useAtlas();
  const statusText = tr(statuses[item.status]);
  const fundingText = item.fund
    ? `${num(item.fund)} ${tr("دلار آمریکا|USD")}`
    : tr("مبلغ اعلام نشده|Funding not specified");
  const daysLeft = item.left >= 0 ? `${num(item.left)} ${tr("روز مانده|days left")}` : "";
  const countryText = tr(countries[item.country]);
  const fieldText = tr(fields[item.field]);

  return (
    <article
      className="card border border-border group-hover/30 transition-colors"
      onClick={() => visit(item.id)}
    >
      <div className="line">
        <span className={"badge s" + item.status}>
          {statusText}
        </span>
      </div>
      <h3 className="line-clamp-2">{tr(item.title)}</h3>
      <small>
        {item.org && <Building2 className="w-3 h-3 mr-1" />}{tr(orgs[item.org])}
        ·
        {item.country && <Icon className="w-3 h-3 mr-1" />}{countryText}
      </small>
      <p className="line-clamp-2">{tr(item.text)}</p>
      <div className="tags">
        <small>{tr(subs[item.sub])}</small>
        <small>{tr(goals[item.goal])}</small>
      </div>
      <strong>
        {item.fund
          ? `${num(item.fund)} ${tr("دلار آمریکا|USD")}`
          : tr("مبلغ اعلام نشده|Funding not specified")}
      </strong>
      <small>
        <CalendarDays />
        {day(item.end, en)}{" "}
        {item.left >= 0 && ` · ${num(item.left)} ${tr("روز مانده|days left")}`}
      </small>
      <button
        className="outline mt-2 w-full"
        onClick={() => visit(item.id)}
      >
        {t("مشاهده جزئیات|View details")}
        <Arrow className="w-4 h-4 ml-2" />
      </button>
    </article>
  );
}