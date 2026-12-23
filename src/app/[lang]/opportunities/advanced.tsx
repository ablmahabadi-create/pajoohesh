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

export function AdvancedSearchPage() {
  const { t, num, data, visit, ready, setDraft } = useAtlas();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [localParams, setLocalParams] = useState<Filters>({});
  const [hasRan, setHasRan] = useState(false);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);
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

  const handleToggleDrawer = useCallback(() => setShowMobileDrawer((s) => !s), []);

  const handleSaveSearch = useCallback(() => {
    setIsSaving(true);
    setDraft(query);
    setIsSaving(false);
  }, [query, setDraft]);

  return (
    <Suspense fallback>
      <div className="min-h-screen bg-background p-4 md:p-6">
        {/* Mobile drawer trigger */}
        <button
          onClick={handleToggleDrawer}
          className="md:hidden mb-4 flex items-center gap-2"
        >
          <ChevronDown className="w-5 h-5" />
          {t("فیلترها|Filters")}
        </button>

        <header className="mb-6">
          <h1 className="text-2xl font-bold">{t("جست‌وجوی پیشرفته|Advanced search")}</h1>
        </header>

        {/* Filters Sidebar - Desktop */}
        <div className="hidden md:block mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {t("کلمه کلیدی|Keyword")}
                <input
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
                  className="rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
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

            <div className="mt-6">
              <button
                onClick={handleToggleDrawer}
                className="w-full flex justify-center rounded-md px-4 py-2"
              >
                {t("بستن فیلترها|Close filters")}
              </button>
              <button
                onClick={() => run({ ...localParams, set: "1" })}
                className="w-full flex justify-center rounded-md mt-2 px-4 py-2"
              >
                {t("ذخیره جست‌وجای من|Save this search")}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Filters Drawer */}
        {showMobileDrawer && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="bg-white rounded-xl w-full max-w-2xl p-6 space-y-6">
              <button
                onClick={handleToggleDrawer}
                className="absolute right-4 top-4 text-gray-500"
              >
                <X className="w-6 h-6" />
              </button>
              <h2 className="text-xl font-bold">{t("فیلترهای پیشرفته|Advanced filters")}</h2>
              {/* Same filter form as desktop but simplified */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const searchInput = (e.target as HTMLFormElement).querySelector(
                    'input[name="q"]'
                  ) as HTMLInputElement;
                  if (searchInput?.value) {
                    setLocalParams({ ...localParams, q: searchInput.value });
                  }
                }}
              >
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {t("کلمه کلیدی|Keyword")}
                    <input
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

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("کشور|Country")}
                    <select
                      value={localParams.country || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, country: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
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

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("حوزه علمی|Scientific field")}
                    <select
                      value={localParams.field || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, field: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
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

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("مقطع|Level")}
                    <select
                      value={localParams.sub || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, sub: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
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

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("وضعیت|Status")}
                    <select
                      value={localParams.status || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, status: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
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

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("بودجهMinimum|Min budget")}
                    <input
                      type="number"
                      value={localParams.min || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, min: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("بودجهMaximum|Max budget")}
                    <input
                      type="number"
                      value={localParams.max || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, max: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("تاریخ شروع|Start date")}
                    <input
                      type="date"
                      value={localParams.from || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, from: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    {t("تاریخ پایان|End date")}
                    <input
                      type="date"
                      value={localParams.to || ""}
                      onChange={(e) =>
                        setLocalParams({ ...localParams, to: e.target.value })
                      }
                      className="w-full rounded border border-border px-3 py-2 focus:ring-2 focus-ring-inset focus-ring-200[light]/50 focus:ring-4 focus-ring-800[dark]/40"
                    />
                  </label>
                </div>

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={handleToggleDrawer}
                    className="flex-1 rounded-md px-4 py-2"
                  >
                    {t("بستن|Close")}
                  </button>
                  <button
                    type="button"
                    onClick={() => run({ ...localParams, set: "1" })}
                    className="flex-1 rounded-md px-4 py-2"
                  >
                    {t("ذخیره|Save")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Main content area */}
        <main className="pt-6">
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
                  onClick={() => setShowMobileDrawer(true)}
                  className="mt-4 btn"
                >
                  {t("فیلترهای پیشرفته|Advanced filters")}
                </button>
              </div>
            )}

            {ready && results.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.map((item, index) => (
                  <AdvancedArticle key={item.id} item={item} index={index} t={t} navigate={navigate} />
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