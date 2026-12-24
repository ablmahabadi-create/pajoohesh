import { notFound } from "next/navigation";
import Link from "next/link";
import { PageShell, PageHead } from "@/components/PageShell";
import { serverFetch } from "@/lib/server-api";
import { buildQuery, Country, localizedName, type ConferenceListItem, type Paginated } from "@/lib/api";
import { ConferenceCard } from "@/components/conferences/conference-card";
import { tr } from "../../../../catalog";

interface PageProps {
  params: Promise<{ lang: string; id: string }>;
}

export default async function CountryDetailPage({ params }: PageProps) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = tr(en);

  const res = await serverFetch<Country>(`/countries/${id}/`);
  if (!res.ok || !res.data) {
    notFound();
  }
  const country = res.data;
  const name = localizedName(country, lang);
  const conferencesRes = await serverFetch<Paginated<ConferenceListItem>>(
    `/conferences/${buildQuery({ country: country.iso_code, page_size: 3, ordering: "start_date" })}`,
    { revalidate: 120 },
  );
  const conferences = conferencesRes.ok ? conferencesRes.data.results : [];

  return (
    <PageShell lang={lang} crumbs={[
      { label: t("کاوش علمی|Research atlas"), href: `/${lang}/atlas` },
      { label: t("کشورها|Countries"), href: `/${lang}/atlas/countries` },
      { label: name },
    ]}>
      <PageHead
        en={en}
        eyebrow={t("اطلس جغرافیا و دیپلماسی علمی|Scientific Atlas & Diplomacy")}
        title={name}
        desc={
          country.iso_code
            ? `${t("کد بین‌المللی ISO:|ISO Code:")} ${country.iso_code}${country.iso3_code ? ` / ${country.iso3_code}` : ""}`
            : undefined
        }
      />
      <div className="detail-layout">
        <section className="panel">
          <h2 className="panel-title">
            {t("پروفایل همکاری‌های علمی و پژوهشی|Research & Scientific Profile")}
          </h2>
          <p>
            {t(
              "اطلاعات همکاری‌های دوجانبه، سازمان‌های حمایتی فعال و گرنت‌های پژوهشی مشترک مرتبط با این کشور در اطلس گردآوری شده است.|Bilateral research collaborations, active support organizations, and collaborative grant schemes for this country are indexed in the atlas.",
            )}
          </p>
        </section>
        <aside>
          <div className="panel">
            <div className="kv">
              <small>{t("منطقه|Region")}</small>
              <b>{country.region || "—"}</b>
            </div>
            <div className="kv">
              <small>{t("قاره|Continent")}</small>
              <b>{country.continent || "—"}</b>
            </div>
            <div className="kv">
              <small>{t("نام اصلی|Original name")}</small>
              <b>{country.original_name || name}</b>
            </div>
            {country.aliases && country.aliases.length > 0 && (
              <div className="kv">
                <small>{t("نام‌های دیگر|Aliases")}</small>
                <b>{country.aliases.join("، ")}</b>
              </div>
            )}
            <Link
              href={`/${lang}/opportunities?country=${encodeURIComponent(country.iso_code)}`}
              className="primary"
              style={{ marginTop: "var(--space-5)" }}
            >
              {t("فرصت‌های این کشور در سامانه|Browse published opportunities")}
            </Link>
            <Link
              href={`/${lang}/atlas/organizations`}
              className="outline"
              style={{ marginTop: "var(--space-3)" }}
            >
              {t("سازمان‌های مرتبط|Related organizations")}
            </Link>
            <Link
              href={`/${lang}/conferences?country=${encodeURIComponent(country.iso_code)}`}
              className="outline"
              style={{ marginTop: "var(--space-3)" }}
            >
              {t("همایش‌های این کشور|Conferences in this country")}
            </Link>
          </div>
        </aside>
      </div>
      {conferences.length > 0 && (
        <section className="conf-similar" aria-labelledby="country-conferences-heading">
          <div className="line">
            <h2 id="country-conferences-heading">{t("همایش‌های علمی این کشور|Scientific conferences in this country")}</h2>
            <Link className="more" href={`/${lang}/conferences?country=${encodeURIComponent(country.iso_code)}`}>
              {t("مشاهده همه|View all")}
            </Link>
          </div>
          <div className="conf-grid conf-grid--compact">
            {conferences.map((item) => (
              <ConferenceCard key={item.id} item={item} lang={lang} compact />
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
