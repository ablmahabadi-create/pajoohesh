import Link from "next/link";
import { SearchX, SlidersHorizontal } from "lucide-react";
import type { Country, Discipline, OpportunityListItem, Organization, Paginated } from "@/lib/api";
import { buildQuery, listResults } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import {
  DEFAULT_ORDERING,
  pageUrl,
  parseQuery,
  toOpportunitiesApiParams,
  withChanges,
} from "@/lib/search-params";
import { activeFilterCount, makeT } from "@/lib/discovery";
import { DiscoverySearch } from "./discovery-search";
import { FilterPanel } from "./filter-panel";
import { FilterDrawer } from "./filter-drawer";
import { ActiveFilters } from "./active-filters";
import { ResultsToolbar } from "./results-toolbar";
import { DiscoveryPagination } from "./pagination";
import { ScrollMemory } from "./scroll-memory";
import { StateNotice } from "@/components/StateNotice";
import { RetryButton } from "./retry-button";
import { OpportunityCard } from "@/components/opportunity-card";

const PAGE_SIZE = 20;

/**
 * Shared server explorer for /opportunities and /opportunities/advanced.
 * Reads the canonical URL query, fetches real API data and facets, and renders
 * the shared search bar, faceted sidebar/drawer, toolbar, cards and pagination.
 */
export async function OpportunityExplorer({
  lang,
  rawQuery,
  base,
  full,
}: {
  lang: string;
  rawQuery: Record<string, string | string[] | undefined>;
  base: string;
  full: boolean;
}) {
  const en = lang === "en";
  const t = makeT(en);
  const query = parseQuery(rawQuery);
  const apiParams = toOpportunitiesApiParams(query);

  const [result, countriesRes, disciplinesRes, organizationsRes] = await Promise.all([
    serverFetch<Paginated<OpportunityListItem>>(`/opportunities/${buildQuery(apiParams)}`, {
      revalidate: 0,
    }),
    serverFetch<Paginated<Country> | Country[]>(`/countries/${buildQuery({ page_size: 300 })}`, {
      revalidate: 600,
    }),
    serverFetch<Paginated<Discipline> | Discipline[]>(
      `/disciplines/${buildQuery({ page_size: 200 })}`,
      { revalidate: 600 },
    ),
    serverFetch<Paginated<Organization> | Organization[]>(
      `/organizations/${buildQuery({ page_size: 300 })}`,
      { revalidate: 600 },
    ),
  ]);

  const countries = countriesRes.ok ? listResults(countriesRes.data) : [];
  const disciplines = disciplinesRes.ok ? listResults(disciplinesRes.data) : [];
  const organizations = organizationsRes.ok ? listResults(organizationsRes.data) : [];
  const facets = result.ok ? result.data.facets : undefined;
  const records = result.ok ? result.data.results : [];
  const total = result.ok ? result.data.count : 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeCount = activeFilterCount(query);
  const firstPageUrl = pageUrl(lang, base, {
    ...query,
    page: 1,
    ordering: query.ordering === DEFAULT_ORDERING ? DEFAULT_ORDERING : query.ordering,
  });

  const filterProps = {
    lang,
    base,
    query,
    en,
    facets,
    countries,
    disciplines,
    organizations,
    full,
    mode: "opportunities" as const,
  };

  return (
    <>
      <DiscoverySearch
        key={`${query.q}|${query.mode}|${query.titleOnly ? "1" : ""}`}
        lang={lang}
        base={base}
        query={query}
        en={en}
      />
      <ActiveFilters
        lang={lang}
        base={base}
        query={query}
        en={en}
        countries={countries}
        disciplines={disciplines}
        organizations={organizations}
      />
      <ScrollMemory />

      <div className="discovery-layout">
        <aside className="filter-aside" aria-label={t("فیلترهای نتایج|Result filters")}>
          <FilterPanel {...filterProps} idPrefix="aside" />
        </aside>

        <div className="discovery-main">
          <div className="discovery-mobile-bar">
            <FilterDrawer en={en} activeCount={activeCount}>
              <FilterPanel {...filterProps} idPrefix="drawer" />
            </FilterDrawer>
          </div>

          {!result.ok ? (
            <StateNotice tone="error" title={t("دریافت نتایج ممکن نشد|Results could not be loaded")}>
              {result.status === 404 ? (
                <>
                  <p>
                    {t(
                      "این صفحه از نتایج وجود ندارد. به صفحه اول نتایج برگردید.|This results page does not exist. Go back to the first page of results.",
                    )}
                  </p>
                  <div className="actions">
                    <Link className="outline" href={firstPageUrl}>
                      {t("صفحه اول نتایج|First page of results")}
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    {t(
                      "ارتباط با سامانه برقرار نشد یا پاسخ معتبری دریافت نشد. اجرا بودن API و نشانی آن را بررسی کنید.|The service did not respond with valid data. Check that the API is running and reachable.",
                    )}
                  </p>
                  <p className="muted">
                    <span className="ltr-inline">{result.message}</span>
                  </p>
                  <div className="actions">
                    <RetryButton en={en} />
                    {activeCount > 0 && (
                      <Link className="outline" href={`/${lang}${base}`}>
                        {t("پاک کردن فیلترها|Clear filters")}
                      </Link>
                    )}
                  </div>
                </>
              )}
            </StateNotice>
          ) : (
            <>
              <ResultsToolbar
                lang={lang}
                base={base}
                query={query}
                en={en}
                page={query.page}
                totalPages={totalPages}
                count={total}
                unitFa="فرصت پژوهشی"
                unitEn="research opportunities"
                showSort
              />

              {records.length === 0 ? (
                <StateNotice
                  icon={activeCount > 0 ? SearchX : SlidersHorizontal}
                  title={
                    activeCount > 0
                      ? t("نتیجه‌ای با این فیلترها یافت نشد|No results match these filters")
                      : t("هنوز فرصتی منتشر نشده است|No opportunities published yet")
                  }
                >
                  {activeCount > 0 ? (
                    <>
                      <p>
                        {t(
                          "می‌توانید فیلترها را کم کنید یا بخشی از آن‌ها را بردارید. پیشنهاد می‌شود ابتدا محدوده مبلغ و تاریخ‌ها را بازتر کنید.",
                          "Try fewer filters or remove some of them. Widening the amount range and dates usually helps first.",
                        )}
                      </p>
                      <div className="actions">
                        <Link className="primary" href={`/${lang}${base}`}>
                          {t("پاک کردن فیلترها|Clear filters")}
                        </Link>
                        {query.q.trim() && (
                          <Link
                            className="outline"
                            href={`/${lang}/search${buildQuery({ q: query.q.trim() })}`}
                          >
                            {t("جست‌وجو در همه منابع|Search all sources")}
                          </Link>
                        )}
                        <Link className="outline" href={`/${lang}/needs`}>
                          {t("نیازهای پژوهشی|Research needs")}
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>
                        {t(
                          "هنوز فراخوان منتشرشده‌ای در سامانه ثبت نشده است. می‌توانید نیازهای پژوهشی را ببینید یا بعداً دوباره سر بزنید.|No published calls are recorded yet. You can browse research needs or check back later.",
                        )}
                      </p>
                      <div className="actions">
                        <Link className="outline" href={`/${lang}/needs`}>
                          {t("نیازهای پژوهشی|Research needs")}
                        </Link>
                        <Link className="outline" href={`/${lang}/search`}>
                          {t("جست‌وجوی دوزبانه|Bilingual search")}
                        </Link>
                      </div>
                    </>
                  )}
                </StateNotice>
              ) : (
                <div className={query.view === "list" ? "opp-list" : "opp-grid"}>
                  {records.map((item) => (
                    <OpportunityCard item={item} lang={lang} key={item.id} view={query.view} />
                  ))}
                </div>
              )}

              <DiscoveryPagination
                lang={lang}
                base={base}
                query={query}
                page={query.page}
                totalPages={totalPages}
              />

              {total > 0 && query.page < totalPages && (
                <p className="muted discovery-footnote">
                  {t(
                    "برای دیدن نتایج بیشتر، صفحه بعد را باز کنید.",
                    "Open the next page to see more results.",
                  )}{" "}
                  <Link
                    href={pageUrl(lang, base, withChanges(query, { page: query.page + 1 }))}
                  >
                    {t("صفحه بعد", "Next page")}
                  </Link>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
