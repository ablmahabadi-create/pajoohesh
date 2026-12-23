import type { Metadata } from "next";
import Link from "next/link";
import { Search, SearchX, Telescope } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunityCard } from "@/components/opportunity-card";
import { tr } from "../../catalog";
import {
  buildQuery,
  localizeTitle,
  type OpportunityListItem,
  type Paginated,
  type ResearchNeed,
  type SearchHit,
  type SearchResponse,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { SEARCH_MODES, label } from "@/lib/labels";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "جست‌وجو | Search",
};

export default async function SearchPage({
  params,
  searchParams,
}: PageProps<"/[lang]/search">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const str = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";

  const q = str("q").trim().slice(0, 300);
  const mode = str("mode");
  const titleOnly = str("title_only") === "1";
  const page = Math.max(1, Number(str("page") || "1") || 1);
  const pageSize = 20;

  let result: Awaited<ReturnType<typeof serverFetch<SearchResponse>>> | null =
    null;
  if (q) {
    result = await serverFetch<SearchResponse>(
      `/search/${buildQuery({
        q,
        mode,
        title_only: titleOnly ? "1" : "",
        page,
      })}`,
      { revalidate: 0 },
    );
  }

  const hits = result && result.ok ? (result.data.results ?? []) : [];
  const total = result && result.ok ? (result.data.count ?? 0) : 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const related = result && result.ok ? (result.data.related ?? []) : [];

  const pageHref = (target: number) =>
    `/${lang}/search${buildQuery({
      q,
      mode,
      title_only: titleOnly ? "1" : "",
      page: target === 1 ? "" : target,
    })}`;

  return (
    <PageShell
      lang={lang}
      crumbs={[{ label: t("جست‌وجو|Search") }]}
    >
      <PageHead
        en={en}
        eyebrow={t("کشف|Discovery")}
        title={t("جست‌وجوی دوزبانه|Bilingual search")}
        desc={t(
          "در فرصت‌های پژوهشی و نیازهای پژوهشی با پشتیبانی فارسی و انگلیسی جست‌وجو کنید.|Search across research opportunities and research needs with Persian and English support.",
        )}
        actions={
          <Link className="outline" href={`/${lang}/opportunities/advanced`}>
            {t("جست‌وجوی پیشرفته|Advanced search")}
          </Link>
        }
      />

      <form className="filter-bar" method="get" role="search" action={`/${lang}/search`}>
        <div className="filter-field grow">
          <label htmlFor="q">{t("عبارت جست‌وجو|Search query")}</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("موضوع، سازمان، کشور یا کلیدواژه…|Topic, organization, country or keyword…")}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="mode">{t("حالت جست‌وجو|Search mode")}</label>
          <select id="mode" name="mode" defaultValue={mode}>
            <option value="">{t("همه کلمات (پیش‌فرض)|All words (default)")}</option>
            {Object.entries(SEARCH_MODES).map(([value, names]) => (
              <option key={value} value={value}>
                {en ? names.split("|")[1] : names.split("|")[0]}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="title_only">{t("دامنه|Scope")}</label>
          <select id="title_only" name="title_only" defaultValue={titleOnly ? "1" : ""}>
            <option value="">{t("عنوان و متن|Title and body")}</option>
            <option value="1">{t("فقط عنوان‌ها|Titles only")}</option>
          </select>
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {t("جست‌وجو|Search")}
        </button>
        {q && (
          <Link className="outline" href={`/${lang}/search`}>
            {t("پاک کردن|Clear")}
          </Link>
        )}
      </form>

      {!q ? (
        <div className="notice" role="status">
          <strong>
            <Search size={17} /> {t("عبارت خود را وارد کنید|Enter a query")}
          </strong>
          <p>
            {t(
              "می‌توانید در فرصت‌ها و نیازهای پژوهشی هم‌زمان جست‌وجو کنید. برای فیلترهای دقیق‌تر از جست‌وجوی پیشرفته استفاده کنید.|You can search opportunities and research needs at the same time. Use advanced search for finer filters.",
            )}
          </p>
          <div className="actions">
            <Link className="outline" href={`/${lang}/opportunities`}>
              {t("فرصت‌های پژوهشی|Opportunities")}
            </Link>
            <Link className="outline" href={`/${lang}/needs`}>
              {t("نیازهای پژوهشی|Research needs")}
            </Link>
          </div>
        </div>
      ) : !result || !result.ok ? (
        <div className="notice" role="alert">
          <strong>{t("API در دسترس نیست|API unavailable")}</strong>
          <p>
            {t(
              "دریافت داده واقعی ممکن نشد. اجرا بودن بک‌اند و تنظیم API_BASE_URL را بررسی کنید.|We could not load real data. Check that the backend is running and API_BASE_URL is set.",
            )}
          </p>
          {result && !result.ok && <p className="muted">{result.message}</p>}
        </div>
      ) : hits.length === 0 ? (
        <div className="notice" role="status">
          <strong>
            <SearchX size={17} /> {t("نتیجه‌ای یافت نشد|No results")}
          </strong>
          <p>
            {t(
              "عبارت دیگری را امتحان کنید یا حالت جست‌وجو را تغییر دهید.|Try another query or change the search mode.",
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${total.toLocaleString("en")} results · page ${page} of ${totalPages}`
                : `${total.toLocaleString("fa-IR")} نتیجه · صفحه ${page.toLocaleString("fa-IR")} از ${totalPages.toLocaleString("fa-IR")}`}
            </p>
            {mode && (
              <span className="badge">{label(SEARCH_MODES, mode, en)}</span>
            )}
          </div>
          <div className="grid">
            {hits.map((hit) => (
              <SearchHitCard key={`${hit.record_type}-${hit.id}`} hit={hit} lang={lang} />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="pager" aria-label={t("صفحه‌بندی|Pagination")}>
              {page > 1 && (
                <Link className="outline" href={pageHref(page - 1)}>
                  {t("قبلی|Previous")}
                </Link>
              )}
              {page < totalPages && (
                <Link className="outline" href={pageHref(page + 1)}>
                  {t("بعدی|Next")}
                </Link>
              )}
            </nav>
          )}
          {related.length > 0 && (
            <section aria-label={t("موارد مرتبط|Related items")}>
              <p className="muted">
                {t("موارد مرتبط|Related items")} ({related.length})
              </p>
            </section>
          )}
        </>
      )}
    </PageShell>
  );
}

function SearchHitCard({ hit, lang }: { hit: SearchHit; lang: string }) {
  const en = lang === "en";
  const t = tr(en);
  if (hit.record_type === "opportunity") {
    const item = hit.data as OpportunityListItem;
    return <OpportunityCard item={item} lang={lang} />;
  }
  const need = hit.data as ResearchNeed;
  const title = localizeTitle(
    {
      original_title: need.original_title || need.title,
      localized_titles: need.localized_titles,
    },
    lang,
  );
  return (
    <article className="card">
      <div className="line">
        <span className="badge">{t("نیاز پژوهشی|Research need")}</span>
      </div>
      <h3>
        <Link href={`/${lang}/needs/${need.id}`}>{title}</Link>
      </h3>
      {need.summary && <p className="clamp-3">{need.summary}</p>}
      <div className="tags">
        <small>
          <Telescope size={14} />
          {t("نیاز پژوهشی|Research need")}
        </small>
        {need.publication_date && (
          <small>{formatDate(need.publication_date, lang)}</small>
        )}
      </div>
      <Link className="outline" href={`/${lang}/needs/${need.id}`}>
        {t("مشاهده جزئیات|View details")}
      </Link>
    </article>
  );
}
