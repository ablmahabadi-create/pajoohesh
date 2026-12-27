import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  MapPin,
  Search,
  SearchX,
  Spotlight,
  Telescope,
} from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { OpportunityCard } from "@/components/opportunity-card";
import { DiscoverySearch } from "@/components/discovery/discovery-search";
import { FilterPanel } from "@/components/discovery/filter-panel";
import { FilterDrawer } from "@/components/discovery/filter-drawer";
import { ActiveFilters } from "@/components/discovery/active-filters";
import { ResultsToolbar } from "@/components/discovery/results-toolbar";
import { DiscoveryPagination } from "@/components/discovery/pagination";
import { ScrollMemory } from "@/components/discovery/scroll-memory";
import { RetryButton } from "@/components/discovery/retry-button";
import {
  buildQuery,
  listResults,
  localizeTitle,
  type ConferenceListItem,
  type Country,
  type Discipline,
  type FacetsResponse,
  type OpportunityListItem,
  type Organization,
  type Paginated,
  type ResearchNeed,
  type SearchHit,
  type SearchResponse,
} from "@/lib/api";
import { serverFetch, type ServerResult } from "@/lib/server-api";
import { deadlineInfo, activeFilterCount, makeT } from "@/lib/discovery";
import { formatDateDual, tehranToday } from "@/lib/format";
import { RECORD_TYPES, label } from "@/lib/labels";
import { ConferenceCard } from "@/components/conferences/conference-card";
import { confTitle } from "@/lib/conferences";
import {
  pageUrl,
  parseQuery,
  toSearchApiParams,
  withChanges,
} from "@/lib/search-params";

export const metadata: Metadata = {
  title: "جست‌وجو | Search",
};

const PAGE_SIZE = 20;

export default async function SearchPage({
  params,
  searchParams,
}: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  const rawQuery = await searchParams;
  const en = lang === "en";
  const t = makeT(en);
  const query = parseQuery(rawQuery);
  const hasQuery = Boolean(query.q.trim());
  const apiParams = toSearchApiParams(query);

  const [result, facetsRes, countriesRes, disciplinesRes, organizationsRes] =
    await Promise.all([
      hasQuery
        ? serverFetch<SearchResponse>(`/search/${buildQuery(apiParams)}`, { revalidate: 0 })
        : Promise.resolve<ServerResult<SearchResponse> | null>(null),
      hasQuery
        ? serverFetch<FacetsResponse>(
            `/search/facets/${buildQuery(toSearchApiParams(query, 1))}`,
            { revalidate: 0 },
          )
        : Promise.resolve<ServerResult<FacetsResponse> | null>(null),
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
  const facets = facetsRes && facetsRes.ok ? facetsRes.data.facets : undefined;
  const hits = result && result.ok ? result.data.results : [];
  const total = result && result.ok ? result.data.count : 0;
  const related = result && result.ok ? (result.data.related ?? []) : [];
  const relatedTerms = result && result.ok ? (result.data.related_terms ?? []) : [];
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const Arrow = en ? ArrowRight : ArrowLeft;
  const view = query.view;
  const activeCount = activeFilterCount(query);
  const today = tehranToday();

  const filterProps = {
    lang,
    base: "/search",
    query,
    en,
    facets,
    countries,
    disciplines,
    organizations,
    full: false,
    mode: "search" as const,
  };

  return (
    <PageShell lang={lang} crumbs={[{ label: t("جست‌وجو|Search") }]}>
      <PageHead
        en={en}
        eyebrow={t("کشف|Discovery")}
        title={t("جست‌وجوی دوزبانه|Bilingual search")}
        desc={t(
          "در فرصت‌های پژوهشی، نیازهای پژوهشی و همایش‌های علمی با پشتیبانی فارسی و انگلیسی جست‌وجو کنید. معادل‌های واژه‌نامه‌ای و مفاهیم مرتبط را موتور جست‌وجو تشخیص می‌دهد.|Search research opportunities, research needs and scientific conferences with Persian and English support. The search engine detects glossary equivalents and related concepts.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/opportunities/advanced`}>
              {t("جست‌وجوی پیشرفته|Advanced search")}
            </Link>
            <Link className="outline" href={`/${lang}/opportunities`}>
              {t("همه فرصت‌ها|All opportunities")}
            </Link>
          </>
        }
      />

      <DiscoverySearch
        key={`${query.q}|${query.mode}|${query.titleOnly ? "1" : ""}`}
        lang={lang}
        base="/search"
        query={query}
        en={en}
        showSearchOptions
      />

      {!hasQuery ? (
        <StateNotice icon={Search} title={t("عبارت خود را وارد کنید|Enter a query")}>
          <p>
            {t(
              "موضوع، نام سازمان، کشور یا کلیدواژه را بنویسید. پیشنهادهای واقعی از واژه‌نامه و فرصت‌ها هنگام تایپ نمایش داده می‌شوند و جست‌وجوهای اخیر این دستگاه در همان کادر در دسترس است.|Type a topic, organization, country or keyword. Real glossary and opportunity suggestions appear while you type, and recent searches from this device are available in the same box.",
            )}
          </p>
          <div className="actions">
            <Link className="outline" href={`/${lang}/opportunities`}>
              {t("مرور فرصت‌های پژوهشی|Browse opportunities")}
            </Link>
            <Link className="outline" href={`/${lang}/needs`}>
              {t("نیازهای پژوهشی|Research needs")}
            </Link>
            <Link className="outline" href={`/${lang}/opportunities/advanced`}>
              {t("جست‌وجوی پیشرفته|Advanced search")}
            </Link>
          </div>
        </StateNotice>
      ) : (
        <>
          <ActiveFilters
            lang={lang}
            base="/search"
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

              {!result || !result.ok ? (
                <StateNotice
                  tone="error"
                  title={t("جست‌وجو انجام نشد|Search could not be completed")}
                >
                  <p>
                    {t(
                      "ارتباط با سامانه برقرار نشد یا پاسخ معتبری دریافت نشد. اجرا بودن API و نشانی آن را بررسی کنید.|The service did not respond with valid data. Check that the API is running and reachable.",
                    )}
                  </p>
                  {result && !result.ok && (
                    <p className="muted">
                      <span className="ltr-inline">{result.message}</span>
                    </p>
                  )}
                  <div className="actions">
                    <RetryButton en={en} />
                    <Link className="outline" href={`/${lang}/search`}>
                      {t("شروع دوباره|Start over")}
                    </Link>
                  </div>
                </StateNotice>
              ) : (
                <>
                  <ResultsToolbar
                    lang={lang}
                    base="/search"
                    query={query}
                    en={en}
                    page={query.page}
                    totalPages={totalPages}
                    count={total}
                    unitFa="نتیجه"
                    unitEn="results"
                    showSort={false}
                  />

                  {result.data.query?.normalized &&
                    result.data.query.normalized !== query.q.trim().toLowerCase() && (
                      <p className="search-normalized muted">
                        {t("عبارت نرمال‌شده توسط موتور:", "Query normalized by the engine:")}{" "}
                        <bdi>{result.data.query.normalized}</bdi>
                        {relatedTerms.length > 0 && (
                          <>
                            {" · "}
                            {t("مفاهیم مرتبط:", "Related terms:")}{" "}
                            <bdi>{relatedTerms.join(en ? ", " : "، ")}</bdi>
                          </>
                        )}
                      </p>
                    )}

                  {hits.length === 0 ? (
                    <StateNotice
                      icon={SearchX}
                      title={t("نتیجه‌ای یافت نشد|No results found")}
                    >
                      <p>
                        {en
                          ? `Nothing matched “${query.q.trim()}”. Try another spelling, change the search mode, or widen the result scope.`
                          : `برای «${query.q.trim()}» نتیجه‌ای پیدا نشد. املای دیگری را امتحان کنید، حالت جست‌وجو را تغییر دهید یا دامنه نتایج را بازتر کنید.`}
                      </p>
                      <div className="actions">
                        <Link className="primary" href={`/${lang}/search`}>
                          {t("جست‌وجوی تازه|New search")}
                        </Link>
                        {activeCount > 0 && (
                          <Link
                            className="outline"
                            href={pageUrl(lang, "/search", withChanges(query, {
                              collection: "",
                              types: [],
                              statuses: [],
                              disciplines: [],
                              currency: "",
                            }))}
                          >
                            {t("حذف فیلترها|Clear filters")}
                          </Link>
                        )}
                        <Link className="outline" href={`/${lang}/opportunities`}>
                          {t("مرور همه فرصت‌ها|Browse all opportunities")}
                        </Link>
                      </div>
                    </StateNotice>
                  ) : (
                    <div className={view === "list" ? "opp-list" : "opp-grid"}>
                      {hits.map((hit) => (
                        <SearchHitCard
                          key={`${hit.record_type}-${hit.id}`}
                          hit={hit}
                          lang={lang}
                          en={en}
                          view={view}
                          today={today}
                          Arrow={Arrow}
                        />
                      ))}
                    </div>
                  )}

                  <DiscoveryPagination
                    lang={lang}
                    base="/search"
                    query={query}
                    page={query.page}
                    totalPages={totalPages}
                  />

                  {related.length > 0 && (
                    <section className="panel related-panel" aria-labelledby="related-heading">
                      <h2 className="panel-title" id="related-heading">
                        <Telescope size={19} aria-hidden="true" />
                        {t("مفاهیم مرتبط (خارج از نتایج مستقیم)", "Related concepts (outside direct results)")}
                      </h2>
                      <p className="muted">
                        {t(
                          "موتور جست‌وجو این موارد را از مفاهیم مرتبط واژه‌نامه پیدا کرده است، نه از تطبیق مستقیم عبارت شما.|The search engine found these through glossary related concepts, not a direct match to your query.",
                        )}
                      </p>
                      <ul className="related-list">
                        {related.map((hit) => {
                          const item = hit.data as OpportunityListItem & ResearchNeed & ConferenceListItem;
                          const isOpportunity = hit.record_type === "opportunity";
                          const isConference = hit.record_type === "conference";
                          const href = isOpportunity
                            ? `/${lang}/opportunities/${hit.id}/${item.slug || "detail"}`
                            : isConference
                              ? `/${lang}/conferences/${hit.id}`
                              : `/${lang}/needs/${hit.id}`;
                          return (
                            <li key={`related-${hit.record_type}-${hit.id}`}>
                              <span
                                className={`badge badge--${
                                  isOpportunity || isConference ? "info" : "neutral"
                                }`}
                              >
                                {label(RECORD_TYPES, hit.record_type, en)}
                              </span>
                              <Link href={href}>
                                {isConference
                                  ? confTitle(item, lang)
                                  : localizeTitle(item, lang)}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </PageShell>
  );
}

function SearchHitCard({
  hit,
  lang,
  en,
  view,
  today,
  Arrow,
}: {
  hit: SearchHit;
  lang: string;
  en: boolean;
  view: "grid" | "list";
  today: string;
  Arrow: typeof ArrowLeft | typeof ArrowRight;
}) {
  const t = makeT(en);
  if (hit.record_type === "opportunity") {
    return (
      <OpportunityCard
        item={hit.data as OpportunityListItem}
        lang={lang}
        view={view}
      />
    );
  }
  if (hit.record_type === "conference") {
    return (
      <ConferenceCard
        item={hit.data as ConferenceListItem}
        lang={lang}
        view={view}
        today={today}
      />
    );
  }
  const need = hit.data as ResearchNeed;
  const title = localizeTitle(
    {
      original_title: need.original_title || need.title,
      localized_titles: need.localized_titles,
    },
    lang,
  );
  const href = `/${lang}/needs/${need.id}`;
  const deadline = deadlineInfo(need.deadline, today, lang);
  const country = en ? need.country_name_en : need.country_name_fa;
  const org = need.organization_name;
  return (
    <article className={`opp-card opp-card--need${view === "list" ? " opp-card--list" : ""}`}>
      <div className="opp-card__top">
        <span className="opp-card__org">
          <Spotlight size={15} aria-hidden="true" />
          <bdi>{org || t("سازمان اعلام نشده|Organization not stated")}</bdi>
        </span>
        <span className="badge badge--neutral">{t("نیاز پژوهشی|Research need")}</span>
      </div>
      <h3 className="opp-card__title">
        <Link href={href} data-detail-link>
          {title}
        </Link>
      </h3>
      {need.summary && <p className="clamp-3 opp-card__summary">{need.summary}</p>}
      <ul className="opp-card__meta">
        {country && (
          <li>
            <MapPin size={14} aria-hidden="true" />
            {country}
          </li>
        )}
        {need.main_discipline_name && (
          <li>
            <span className="sr-only">{t("حوزه علمی", "Discipline")}: </span>
            <bdi>{need.main_discipline_name}</bdi>
          </li>
        )}
      </ul>
      <dl className="opp-card__facts">
        <div>
          <dt>
            <CalendarClock size={15} aria-hidden="true" />
            {t("مهلت", "Deadline")}
          </dt>
          <dd>
            {need.deadline ? (
              <>
                <span>{formatDateDual(need.deadline, lang)}</span>
                {deadline.label && (
                  <span className={`deadline-tag is-${deadline.tone}`}>{deadline.label}</span>
                )}
              </>
            ) : (
              <span className="muted">{t("مهلت ثبت نشده", "No deadline recorded")}</span>
            )}
          </dd>
        </div>
      </dl>
      <div className="opp-card__foot">
        <Link className="outline sm" href={href} data-detail-link>
          {t("مشاهده جزئیات", "View details")}
          <Arrow size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
