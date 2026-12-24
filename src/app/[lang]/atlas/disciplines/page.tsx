import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../../catalog";
import { listResults, type Paginated } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "رشته‌های علمی | Disciplines",
};

type Discipline = {
  id: number;
  code: string;
  name_fa: string;
  name_en: string;
  parent_code?: string | null;
  classification_system?: string;
};

export default async function DisciplinesPage({ params, searchParams }: PageProps<"/[lang]/atlas/disciplines">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const q = typeof query.q === "string" ? query.q : "";
  const result = await serverFetch<Paginated<Discipline> | Discipline[]>("/disciplines/?page_size=500", {
    revalidate: 600,
  });
  const all = result.ok ? listResults(result.data) : [];
  const disciplines = q
    ? all.filter((d) =>
        (en ? d.name_en : d.name_fa).toLowerCase().includes(q.toLowerCase()) ||
        d.code.toLowerCase().includes(q.toLowerCase()),
      )
    : all;
  const byCode = new Map(disciplines.map((d) => [d.code, d]));
  const roots = disciplines.filter((d) => !d.parent_code || !byCode.has(d.parent_code));
  const childrenOf = (code: string) => disciplines.filter((d) => d.parent_code === code);

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("کاوش علمی|Research atlas"), href: `/${lang}/atlas` },
        { label: t("رشته‌های علمی|Disciplines") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کاوش علمی|Research atlas")}
        title={t("رشته‌های علمی|Disciplines")}
        desc={t(
          "درخت رشته‌های علمی؛ با انتخاب هر رشته، فرصت‌های همان حوزه را ببینید.|The tree of scientific disciplines; pick one to see opportunities in that field.",
        )}
      />

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field grow">
          <label htmlFor="q">{t("جست‌وجوی رشته|Search disciplines")}</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder={t("نام رشته…|Discipline name…")} />
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {t("جست‌وجو|Search")}
        </button>
        {q && (
          <a className="outline" href={`/${lang}/atlas/disciplines`}>
            {t("پاک کردن|Clear")}
          </a>
        )}
      </form>

      {!result.ok ? (
        <div className="notice" role="alert">
          <strong>{t("API در دسترس نیست|API unavailable")}</strong>
          <p>{result.message}</p>
        </div>
      ) : roots.length === 0 ? (
        <div className="notice" role="status">
          <strong>
            <SearchX size={17} /> {t("هنوز رشته‌ای ثبت نشده است|No disciplines recorded yet")}
          </strong>
          <p>{t("پس از تکمیل داده پایه، درخت رشته‌ها همین‌جا نمایش داده می‌شود.|The discipline tree appears here once the base data is populated.")}</p>
        </div>
      ) : (
        <div className="result-bar">
          <p className="muted" role="status">
            {en
              ? `${disciplines.length.toLocaleString("en")} disciplines`
              : `${disciplines.length.toLocaleString("fa-IR")} رشته`}
          </p>
        </div>
      )}

      {roots.length > 0 && (
        <div className="stack">
          {roots.map((root) => {
            const children = childrenOf(root.code);
            return (
              <section className="discipline-group" key={root.code}>
                <h2>
                  <GraduationCap size={19} aria-hidden="true" />
                  <Link href={`/${lang}/opportunities?discipline=${root.id}`}>
                    {en ? root.name_en : root.name_fa}
                  </Link>
                  <Link
                    className="outline sm"
                    href={`/${lang}/conferences?discipline=${root.id}`}
                    style={{ marginInlineStart: "auto" }}
                  >
                    {t("همایش‌های این رشته|Conferences")}
                  </Link>
                </h2>
                {children.length > 0 && (
                  <div className="chip-wrap">
                    {children.map((child) => (
                      <Link
                        key={child.code}
                        className="chip"
                        href={`/${lang}/opportunities?discipline=${child.id}`}
                      >
                        {en ? child.name_en : child.name_fa}
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
