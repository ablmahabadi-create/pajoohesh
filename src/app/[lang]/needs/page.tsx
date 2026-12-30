import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, Search, SearchX, Telescope } from "lucide-react";
import { StateNotice } from "@/components/StateNotice";
import { SiteShell } from "@/components/SiteShell";
import {
  buildQuery,
  localizeTitle,
  type Paginated,
  type ResearchNeed,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "نیازهای پژوهشی | Research needs",
};

export default async function NeedsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/needs">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const q = typeof query.q === "string" ? query.q : "";
  const page = Math.max(1, Number(typeof query.page === "string" ? query.page : "1") || 1);
  const result = await serverFetch<Paginated<ResearchNeed>>(
    `/needs/${buildQuery({ search: q, page })}`,
    { revalidate: 60 },
  );

  return (
    <SiteShell lang={lang}>
      <section className="page-head">
        <p className="eyebrow">{en ? "Discovery" : "کشف"}</p>
        <h1>{en ? "Research needs" : "نیازهای پژوهشی"}</h1>
        <p>
          {en
            ? "Research problems and priorities published by organizations — find a need that matches your expertise."
            : "مسئله‌ها و اولویت‌های پژوهشی منتشرشده توسط سازمان‌ها — نیازی را پیدا کنید که با تخصص شما هم‌خوان باشد."}
        </p>
      </section>

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field grow">
          <label htmlFor="q">{en ? "Search needs" : "جست‌وجو در نیازها"}</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={en ? "Topic, problem or keyword…" : "موضوع، مسئله یا کلیدواژه…"}
          />
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {en ? "Search" : "جست‌وجو"}
        </button>
        {q && (
          <Link className="outline" href={`/${lang}/needs`}>
            {en ? "Clear" : "پاک کردن"}
          </Link>
        )}
      </form>

      {!result.ok ? (
        <StateNotice tone="error" title={en ? "API unavailable" : "API در دسترس نیست"}>
          <p>{result.message}</p>
        </StateNotice>
      ) : result.data.results.length === 0 ? (
        <StateNotice
          icon={SearchX}
          title={en ? "No research needs found" : "نیاز پژوهشی یافت نشد"}
        >
          <p>{en ? "Try another keyword." : "کلیدواژه دیگری را امتحان کنید."}</p>
        </StateNotice>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${result.data.count.toLocaleString("en")} research needs`
                : `${result.data.count.toLocaleString("fa-IR")} نیاز پژوهشی`}
            </p>
          </div>
          <div className="card-grid">
            {result.data.results.map((item) => (
              <article className="card card-v2" key={item.id}>
                <span className="stat-icon" aria-hidden="true">
                  <Telescope size={18} />
                </span>
                <h2>
                  {localizeTitle(
                    {
                      original_title: item.original_title || item.title,
                      localized_titles: item.localized_titles,
                    },
                    lang,
                  )}
                </h2>
                {item.summary && <p className="clamp-3">{item.summary}</p>}
                <small>
                  <CalendarClock size={14} />
                  {item.publication_date && !isNaN(new Date(item.publication_date).getTime())
                    ? new Intl.DateTimeFormat(lang === "en" ? "en" : "fa-IR", {
                        dateStyle: "medium",
                        timeZone: "UTC",
                      }).format(new Date(item.publication_date))
                    : "—"}
                </small>
              </article>
            ))}
          </div>
          {(result.data.previous || result.data.next) && (
            <nav className="pager" aria-label={en ? "Pagination" : "صفحه‌بندی"}>
              {result.data.previous && (
                <Link
                  className="outline"
                  href={`/${lang}/needs/${buildQuery({ q, page: Math.max(1, page - 1) })}`}
                >
                  {en ? "Previous" : "قبلی"}
                </Link>
              )}
              {result.data.next && (
                <Link
                  className="outline"
                  href={`/${lang}/needs/${buildQuery({ q, page: page + 1 })}`}
                >
                  {en ? "Next" : "بعدی"}
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </SiteShell>
  );
}
