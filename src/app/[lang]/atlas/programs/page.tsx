import type { Metadata } from "next";
import { CalendarClock, ExternalLink, Landmark, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../../catalog";
import { buildQuery, listResults, localizeTitle, type Paginated, type ResearchProgram } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "برنامه‌های حمایتی | Support programs",
};

export default async function ProgramsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/atlas/programs">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const q = typeof query.q === "string" ? query.q : "";
  const page = Math.max(1, Number(typeof query.page === "string" ? query.page : "1") || 1);
  const result = await serverFetch<Paginated<ResearchProgram>>(
    `/programs/${buildQuery({ search: q, page, page_size: 24 })}`,
    { revalidate: 300 },
  );

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("کاوش علمی|Research atlas"), href: `/${lang}/atlas` },
        { label: t("برنامه‌های حمایتی|Programs") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کاوش علمی|Research atlas")}
        title={t("برنامه‌های حمایتی|Support programs")}
        desc={t(
          "برنامه‌های چندساله حمایت پژوهشی و دوره‌های اعلام‌شده آن‌ها.|Multi-year research support programs and their announced rounds.",
        )}
      />

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field grow">
          <label htmlFor="q">{t("جست‌وجوی برنامه|Search programs")}</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder={t("نام برنامه…|Program name…")} />
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {t("جست‌وجو|Search")}
        </button>
        {q && (
          <a className="outline" href={`/${lang}/atlas/programs`}>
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
            <SearchX size={17} /> {t("هنوز برنامه‌ای ثبت نشده است|No programs recorded yet")}
          </strong>
          <p>
            {t(
              "برنامه‌های حمایتی پس از تکمیل داده پایه در همین صفحه نمایش داده می‌شوند.|Support programs appear here once the base data is populated.",
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${result.data.count.toLocaleString("en")} programs`
                : `${result.data.count.toLocaleString("fa-IR")} برنامه`}
            </p>
          </div>
          <div className="grid">
            {result.data.results.map((item) => (
              <article className="card" key={item.id}>
                <h2>
                  <Landmark size={18} aria-hidden="true" />
                  {localizeTitle(
                    { original_title: item.name, localized_titles: item.localized_names as never },
                    lang,
                  )}
                </h2>
                <div className="tags">
                  {item.short_name && <small>{item.short_name}</small>}
                  {item.program_year && (
                    <small>{t("سال برنامه|Program year")}: {item.program_year.toLocaleString(en ? "en" : "fa-IR")}</small>
                  )}
                  {item.total_program_budget && (
                    <small>
                      {item.total_program_budget} {item.currency || ""}
                    </small>
                  )}
                </div>
                {item.description && <p className="clamp-3">{item.description}</p>}
                {item.rounds?.length ? (
                  <div className="tags">
                    {item.rounds.slice(0, 3).map((round) => (
                      <small key={round.id}>
                        <CalendarClock size={14} />
                        {round.round_label || t("دوره|Round")}: {formatDate(round.deadline, lang)}
                      </small>
                    ))}
                  </div>
                ) : null}
                {item.official_program_url && (
                  <a className="outline sm" href={item.official_program_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={15} />
                    {t("صفحه برنامه|Program page")}
                  </a>
                )}
              </article>
            ))}
          </div>
          {(result.data.previous || result.data.next) && (
            <nav className="pager" aria-label={t("صفحه‌بندی|Pagination")}>
              {result.data.previous && (
                <a className="outline" href={`/${lang}/atlas/programs${buildQuery({ q, page: Math.max(1, page - 1) })}`}>
                  {t("قبلی|Previous")}
                </a>
              )}
              {result.data.next && (
                <a className="outline" href={`/${lang}/atlas/programs${buildQuery({ q, page: page + 1 })}`}>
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
