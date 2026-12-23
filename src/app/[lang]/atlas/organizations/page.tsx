import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ExternalLink, MapPin, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../../catalog";
import { buildQuery, listResults, localizedName, type Organization, type Paginated } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "سازمان‌ها و حامیان | Organizations & sponsors",
};

export default async function OrganizationsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/atlas/organizations">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const q = typeof query.q === "string" ? query.q : "";
  const page = Math.max(1, Number(typeof query.page === "string" ? query.page : "1") || 1);
  const result = await serverFetch<Paginated<Organization>>(
    `/organizations/${buildQuery({ search: q, page, page_size: 24 })}`,
    { revalidate: 300 },
  );

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("کاوش علمی|Research atlas"), href: `/${lang}/atlas` },
        { label: t("سازمان‌ها و حامیان|Organizations") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کاوش علمی|Research atlas")}
        title={t("سازمان‌ها و حامیان|Organizations & sponsors")}
        desc={t(
          "بنیادها، دانشگاه‌ها و نهادهایی که فرصت‌های پژوهشی را حمایت یا منتشر می‌کنند.|Foundations, universities and institutions that fund or publish research opportunities.",
        )}
      />

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field grow">
          <label htmlFor="q">{t("جست‌وجوی سازمان|Search organizations")}</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("نام سازمان…|Organization name…")}
          />
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {t("جست‌وجو|Search")}
        </button>
        {q && (
          <a className="outline" href={`/${lang}/atlas/organizations`}>
            {t("پاک کردن|Clear")}
          </a>
        )}
      </form>

      {!result.ok ? (
        <div className="notice" role="alert">
          <strong>{t("API در دسترس نیست|API unavailable")}</strong>
          <p>{result.message}</p>
        </div>
      ) : result.data.results.length === 0 ? (
        <div className="notice" role="status">
          <strong>
            <SearchX size={17} /> {t("هنوز سازمانی ثبت نشده است|No organizations recorded yet")}
          </strong>
          <p>
            {t(
              "فهرست حامیان پس از تکمیل داده پایه در همین صفحه نمایش داده می‌شود.|The sponsor directory appears here once the base data is populated.",
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${result.data.count.toLocaleString("en")} organizations`
                : `${result.data.count.toLocaleString("fa-IR")} سازمان`}
            </p>
          </div>
          <div className="grid">
            {result.data.results.map((item) => (
              <article className="card" key={item.id}>
                <h2>
                  <Building2 size={18} aria-hidden="true" />
                  <Link href={`/${lang}/atlas/organizations/${item.id}`}>{localizedName(item, lang)}</Link>
                </h2>
                {item.short_name && <small>{item.short_name}</small>}
                {(item.country_name_fa || item.country_name_en) && (
                  <small>
                    <MapPin size={14} />
                    {en ? item.country_name_en : item.country_name_fa}
                  </small>
                )}
                {item.description && <p className="clamp-3">{item.description}</p>}
                {item.official_website && (
                  <a className="outline sm" href={item.official_website} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={15} />
                    {t("وب‌سایت رسمی|Official website")}
                  </a>
                )}
              </article>
            ))}
          </div>
          {(result.data.previous || result.data.next) && (
            <nav className="pager" aria-label={t("صفحه‌بندی|Pagination")}>
              {result.data.previous && (
                <a className="outline" href={`/${lang}/atlas/organizations${buildQuery({ q, page: Math.max(1, page - 1) })}`}>
                  {t("قبلی|Previous")}
                </a>
              )}
              {result.data.next && (
                <a className="outline" href={`/${lang}/atlas/organizations${buildQuery({ q, page: page + 1 })}`}>
                  {t("بعدی|Next")}
                </a>
              )}
            </nav>
          )}
        </>
      )}
    </PageShell>
  );
}
