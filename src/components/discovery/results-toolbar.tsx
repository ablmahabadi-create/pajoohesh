"use client";

import { useRouter } from "next/navigation";
import { ArrowUpDown, LayoutGrid, List } from "lucide-react";
import { makeT, orderingOptions } from "@/lib/discovery";
import { pageUrl, withChanges, type DiscoveryQuery } from "@/lib/search-params";
import { SaveSearchButton } from "./save-search-button";

/**
 * Result bar: real result count, sort control, grid/list toggle, save search.
 * Every control writes to the URL so the state is shareable.
 */
export function ResultsToolbar({
  lang,
  base,
  query,
  en,
  page,
  totalPages,
  count,
  unitFa,
  unitEn,
  showSort = true,
  showSave = true,
}: {
  lang: string;
  base: string;
  query: DiscoveryQuery;
  en: boolean;
  page: number;
  totalPages: number;
  count: number;
  unitFa: string;
  unitEn: string;
  showSort?: boolean;
  showSave?: boolean;
}) {
  const router = useRouter();
  const t = makeT(en);
  const fmt = (value: number) => value.toLocaleString(en ? "en" : "fa-IR");

  function update(patch: Partial<DiscoveryQuery>) {
    router.push(pageUrl(lang, base, withChanges(query, patch)), { scroll: false });
  }

  const sortOptions = orderingOptions(en);

  return (
    <div className="results-toolbar">
      <p className="results-toolbar__count" role="status" aria-live="polite">
        <strong>{fmt(count)}</strong> {t(unitFa, unitEn)}
        <span className="muted">
          {" · "}
          {t("صفحه", "page")} {fmt(page)} {t("از", "of")} {fmt(totalPages)}
        </span>
      </p>

      <div className="results-toolbar__controls">
        {showSort && (
          <label className="toolbar-field">
            <ArrowUpDown size={15} aria-hidden="true" />
            <span className="sr-only">{t("مرتب‌سازی", "Sort by")}</span>
            <select
              value={query.ordering}
              aria-label={t("مرتب‌سازی نتایج", "Sort results")}
              onChange={(event) => update({ ordering: event.target.value })}
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              {!sortOptions.some((option) => option.value === query.ordering) && (
                <option value={query.ordering}>{query.ordering}</option>
              )}
            </select>
          </label>
        )}

        <div
          className="view-toggle"
          role="group"
          aria-label={t("نمای نتایج", "Results view")}
        >
          <button
            type="button"
            aria-pressed={query.view === "grid"}
            aria-label={t("نمای شبکه‌ای", "Grid view")}
            data-tip={t("نمای شبکه‌ای", "Grid view")}
            onClick={() => update({ view: "grid" })}
          >
            <LayoutGrid size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={query.view === "list"}
            aria-label={t("نمای فهرستی", "List view")}
            data-tip={t("نمای فهرستی", "List view")}
            onClick={() => update({ view: "list" })}
          >
            <List size={18} aria-hidden="true" />
          </button>
        </div>

        {showSave && <SaveSearchButton lang={lang} query={query} en={en} />}
      </div>
    </div>
  );
}
