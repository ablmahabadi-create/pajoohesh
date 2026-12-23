"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Loader2,
  TrendingUp,
  Calendar,
  AlertCircle,
  RefreshCw,
  Menu,
  LogOut,
  Bookmark,
  Grid,
  List,
  Search2,
  ArrowLeft,
  ChevronDown,
  Clock,
} from "lucide-react";
import { useAtlas } from "@/app/[lang]/state";
import { Item, Filters, catalog, filter, unique, digits, day, tr } from "@/app/[lang]/catalog";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Suspense } from "react";

export function OpportunitiesPage() {
  const { t, num, data, visit, ready, setDraft } = useAtlas();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [localParams, setLocalParams] = useState<Filters>({});
  const [hasRan, setHasRan] = useState(false);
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
    setDraft(query);
    setIsSaving(false);
  }, [query, setDraft]);

  return (
    <Suspense fallback>
      <div className="min-h-screen bg-background p-4 md:p-6">
        <Header />
        <main className="max-w-7xl mx-auto">
          {/* Opportunities Header */}
          <header className="mb-6 md:mb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">
              <Loader2 className="w-6 h-6 md:w-8 md:h-8 animate-spin text-foreground" />
              <h1 className="text-xl md:text-2xl font-bold">{t("فرصت‌های پژوهشی|Research opportunities")}</h1>
            </div>
          </header>

          {/* Opportunities Grid */}
          <section className="pt-6">
            {ready && data.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.map((item, index) => (
                  <Article key={item.id} item={item} index={index} t={t} navigate={navigate} />
                ))}
              </div>
            )}

            {/* Loading state */}
            {!ready && data.length === 0 && (
              <div className="empty-state py-12 text-center">
                <Loader2 className="w-16 h-16 mx-auto mb-4 animate-spin opacity-50" />
                <p>{t("در حال بارگذاری|Loading...")}</p>
              </div>
            )}

            {/* Empty state */}
            {hasRan && data.length === 0 && (
              <div className="empty-state py-12 text-center">
                <Search2 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <h2>{t("فرصتی با این شرایط یافت نشد.|No matching opportunities.")}</h2>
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

            {/* Load more */}
            {data.length > 12 && (
              <div className="mt-6 text-center">
                <button
                  onClick={() => run({ ...localParams, tab: Number(query.tab || 0) })}
                  className="btn"
                >
                  {t("بارگذاری المزيد|Load more")}
                </button>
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
              onClick={() => navigate("/fa/profile")}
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

function Article({
  item,
  index,
  t,
  navigate,
}: {
  item: Item;
  index: number;
  t: any;
  navigate: any;
}) {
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
      onClick={() => navigate(`/fa/opportunities/${item.id}/${item.title}`)}
    >
      <div className="line">
        <span className={"badge s" + item.status}>
          {statusText}
        </span>
      </div>
      <h3 className="line-clamp-2">
        <a href={`/fa/opportunities/${item.id}/${item.title}`}>
          {tr(item.title)}
        </a>
      </h3>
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
      <strong>{fundingText}</strong>
      <small>
        <CalendarDays />
        {day(item.end, en)}{" "}
        {item.left >= 0 && ` · ${num(item.left)} ${tr("روز مانده|days left")}`}
      </small>
    </article>
  );
}