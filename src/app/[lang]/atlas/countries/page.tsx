import type { Metadata } from "next";
import Link from "next/link";
import { Globe2, MapPin, Search } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../../catalog";
import { listResults, type Paginated, type Country } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "کشOra | Countries",
};

export default async function CountriesPage({ params }: PageProps<"/[lang]/atlas/countries">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  const result = await serverFetch<Paginated<Country> | Country[]>("/countries/?page_size=300", {
    revalidate: 300,
  });

  const countries = result.ok ? listResults(result.data) : [];
  const continents = Array.from(
    new Set(countries.map((c) => c.continent).filter(Boolean) as string[]),
  );

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("کاوش علمی|Research atlas"), href: `/${lang}/atlas` },
        { label: t("کشورها|Countries") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کاوش علمی|Research atlas")}
        title={t("کشورها|Countries")}
        desc={t(
          "کشورهای پوشش‌داده‌شده در پژوه‌نما؛ با انتخاب هر کشور، فرصت‌های همان کشور را ببینید. کره سه‌بعدی در صفحه اصلی قرار دارد.|Countries covered by PajouhNama; pick one to see its opportunities. The 3D globe lives on the homepage.",
        )}
        actions={
          <>
            <Link className="primary" href={`/${lang}#home`}>
              <Globe2 size={17} />
              {t("کره سه‌بعدی|3D globe")}
            </Link>
            <Link className="outline" href={`/${lang}/opportunities`}>
              <Search size={17} />
              {t("جست‌وجوی فرصت‌ها|Search opportunities")}
            </Link>
          </>
        }
      />

      {!result.ok ? (
        <div className="notice" role="alert">
          <strong>{t("API در دسترس نیست|API unavailable")}</strong>
          <p>{result.message}</p>
        </div>
      ) : countries.length === 0 ? (
        <div className="notice" role="status">
          <strong>{t("هنوز کشوری ثبت نشده است|No countries recorded yet")}</strong>
          <p>{t("پس از تکمیل داده پایه، فهرست کشورها همین‌جا نمایش داده می‌شود.|The country list appears here once the base data is populated.")}</p>
        </div>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${countries.length.toLocaleString("en")} countries${continents.length ? ` across ${continents.length} continents` : ""}`
                : `${countries.length.toLocaleString("fa-IR")} کشور${continents.length ? ` در ${continents.length.toLocaleString("fa-IR")} قاره` : ""}`}
            </p>
          </div>
          <ul className="country-list">
            {countries.map((country) => (
              <li key={country.id}>
                <Link
                  href={`/${lang}/atlas/countries/${country.id}`}
                  className="country-row"
                >
                  <span className="badge info">{country.iso_code}</span>
                  <b>{en ? country.name_en : country.name_fa}</b>
                  {country.continent ? (
                    <small>
                      <MapPin size={13} /> {country.continent}
                    </small>
                  ) : null}
                </Link>
                <Link
                  className="outline sm"
                  href={`/${lang}/opportunities?country=${encodeURIComponent(country.iso_code)}`}
                >
                  {t("فرصت‌ها|Opportunities")}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </PageShell>
  );
}
