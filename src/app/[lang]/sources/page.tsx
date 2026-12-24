import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Database, ExternalLink, FileCheck2, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { RetryButton } from "@/components/discovery/retry-button";
import { tr } from "../../catalog";
import { buildQuery, type Paginated, type Source } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "منابع اطلاعاتی | Data sources",
};

function safeUrl(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export default async function SourcesPage({
  params,
  searchParams,
}: PageProps<"/[lang]/sources">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const page = Math.max(1, Number(typeof query.page === "string" ? query.page : "1") || 1);
  const result = await serverFetch<Paginated<Source>>(
    `/sources/${buildQuery({ search: q, page, page_size: 18 })}`,
    { revalidate: 300 },
  );

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("درباره پژوه‌نما|About"), href: `/${lang}/about` },
        { label: t("منابع اطلاعاتی|Data sources") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("شفافیت داده|Data transparency")}
        title={t("منابع اطلاعاتی|Data sources")}
        desc={t(
          "منابع عمومی‌ای که داده‌های پژوه‌نما از آن‌ها گردآوری می‌شود. فقط منابع با اجازه نمایش عمومی در این صفحه دیده می‌شوند.|Public sources used to collect PajouhNama data. Only sources marked for public visibility appear on this page.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/methodology`}>
              {t("روش‌شناسی|Methodology")}
            </Link>
            <Link className="outline" href={`/${lang}/coverage`}>
              {t("پوشش داده‌ها|Data coverage")}
            </Link>
            <Link className="primary" href={`/${lang}/submit/source`}>
              {t("پیشنهاد منبع|Suggest a source")}
            </Link>
          </>
        }
      />

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field grow">
          <label htmlFor="q">{t("جست‌وجوی منبع|Search sources")}</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("نام منبع، سازمان یا دسته داده…|Source name, owner or data category…")}
          />
        </div>
        <button className="primary" type="submit">
          <Search size={17} aria-hidden="true" />
          {t("جست‌وجو|Search")}
        </button>
        {q && (
          <Link className="outline" href={`/${lang}/sources`}>
            {t("پاک کردن|Clear")}
          </Link>
        )}
      </form>

      {!result.ok ? (
        <StateNotice
          tone="error"
          title={t("دریافت فهرست منابع ممکن نشد|Could not load the source list")}
          icon={Database}
        >
          <p>
            {result.status === 0
              ? t(
                  "ارتباط با سامانه برقرار نشد. اجرا بودن API را بررسی کنید.|The service did not respond. Check that the API is running.",
                )
              : t("سامانه خطا برگرداند. لطفاً دوباره تلاش کنید.|The service returned an error. Please try again.")}
          </p>
          <div className="actions">
            <RetryButton en={en} />
          </div>
        </StateNotice>
      ) : result.data.results.length === 0 ? (
        <StateNotice icon={SearchX} title={t("منبعی یافت نشد|No sources found")}>
          <p>
            {q
              ? t("برای این جست‌وجو منبعی ثبت نشده است. عبارت دیگری را امتحان کنید.|No source matches this search. Try another phrase.")
              : t(
                  "هنوز منبعی برای نمایش عمومی ثبت نشده است. می‌توانید منبع پیشنهاد دهید.|No source is recorded for public display yet. You can suggest a source.",
                )}
          </p>
          <div className="actions">
            <Link className="outline" href={`/${lang}/submit/source`}>
              {t("پیشنهاد منبع|Suggest a source")}
            </Link>
          </div>
        </StateNotice>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${result.data.count.toLocaleString("en")} public sources`
                : `${result.data.count.toLocaleString("fa-IR")} منبع عمومی`}
            </p>
            <span className="muted">
              {t(
                "منابع فقط با اجازه نمایش عمومی از API برگردانده می‌شوند.|Only sources with public visibility are returned by the API.",
              )}
            </span>
          </div>
          <div className="grid">
            {result.data.results.map((source) => {
              const url = safeUrl(source.base_url);
              const listingUrl = safeUrl(source.listing_url);
              const country = en
                ? source.country_name_en || source.country_name_fa
                : source.country_name_fa || source.country_name_en;
              return (
                <article className="card source-card" key={source.id}>
                  <span className="badge badge--neutral">
                    <Database size={14} aria-hidden="true" />
                    {source.data_category || t("منبع داده|Data source")}
                  </span>
                  <h2>{source.name}</h2>
                  {(source.short_name || source.owner) && (
                    <p className="muted">
                      {[source.short_name, source.owner].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {source.description && <p>{source.description}</p>}
                  <dl className="kv">
                    {country && (
                      <div>
                        <dt>{t("کشور|Country")}</dt>
                        <dd>
                          <bdi>{country}</bdi>
                        </dd>
                      </div>
                    )}
                    {source.coverage_status && (
                      <div>
                        <dt>{t("وضعیت پوشش|Coverage status")}</dt>
                        <dd>
                          <bdi>{source.coverage_status}</bdi>
                        </dd>
                      </div>
                    )}
                    {source.last_successful_check_at && (
                      <div>
                        <dt>{t("آخرین بررسی موفق|Last successful check")}</dt>
                        <dd>
                          <bdi>{formatDate(source.last_successful_check_at, lang)}</bdi>
                        </dd>
                      </div>
                    )}
                  </dl>
                  <div className="chip-wrap">
                    {url && (
                      <a className="outline sm" href={url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={15} aria-hidden="true" />
                        {t("وب‌سایت منبع|Source website")}
                      </a>
                    )}
                    {listingUrl && (
                      <a className="outline sm" href={listingUrl} target="_blank" rel="noopener noreferrer">
                        <FileCheck2 size={15} aria-hidden="true" />
                        {t("صفحه فهرست|Listing page")}
                      </a>
                    )}
                    <Link className="outline sm" href={`/${lang}/corrections`}>
                      <Building2 size={15} aria-hidden="true" />
                      {t("گزارش خطا در منبع|Report a source error")}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          {(result.data.previous || result.data.next) && (
            <nav className="pager" aria-label={t("صفحه‌بندی|Pagination")}>
              {result.data.previous && (
                <Link className="outline" href={`/${lang}/sources${buildQuery({ q, page: Math.max(1, page - 1) })}`}>
                  {t("قبلی|Previous")}
                </Link>
              )}
              {result.data.next && (
                <Link className="outline" href={`/${lang}/sources${buildQuery({ q, page: page + 1 })}`}>
                  {t("بعدی|Next")}
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </PageShell>
  );
}
