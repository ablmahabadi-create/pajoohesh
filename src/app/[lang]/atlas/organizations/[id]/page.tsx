import { notFound } from "next/navigation";
import Link from "next/link";
import { Building2, ExternalLink, MapPin } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { serverFetch } from "@/lib/server-api";
import { buildQuery, Organization, localizedName, type ConferenceListItem, type Paginated } from "@/lib/api";
import { ConferenceCard } from "@/components/conferences/conference-card";
import { tr } from "../../../../catalog";

interface PageProps {
  params: Promise<{ lang: string; id: string }>;
}

export default async function OrganizationDetailPage({ params }: PageProps) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = tr(en);

  const [res, conferencesRes] = await Promise.all([
    serverFetch<Organization>(`/organizations/${id}/`),
    serverFetch<Paginated<ConferenceListItem>>(
      `/conferences/${buildQuery({ organization: id, page_size: 3, ordering: "start_date" })}`,
      { revalidate: 120 },
    ),
  ]);
  if (!res.ok || !res.data) {
    notFound();
  }
  const org = res.data;
  const name = localizedName(org, lang);
  const conferences = !conferencesRes.ok
    ? []
    : conferencesRes.data.results.filter((item) =>
        item.organizer_names.some((row) => String(row.id) === String(org.id)),
      );

  return (
    <PageShell lang={lang} crumbs={[
      { label: t("کاوش علمی|Research atlas"), href: `/${lang}/atlas` },
      { label: t("سازمان‌ها و حامیان|Organizations"), href: `/${lang}/atlas/organizations` },
      { label: name },
    ]}>
      <PageHead
        en={en}
        eyebrow={t("سازمان‌ها و دانشگاه‌های همکار|Partner Organizations & Universities")}
        title={name}
        desc={
          org.organization_type
            ? `${t("نوع نهاد:|Type:")} ${org.organization_type}`
            : undefined
        }
      />
      <div className="detail-layout">
        <section className="panel">
          <h2 className="panel-title">
            {t("درباره سازمان و برنامه‌های حمایتی|About Organization & Grants")}
          </h2>
          {org.description && <p>{org.description}</p>}
          {org.support_types && org.support_types.length > 0 && (
            <div className="tags" style={{ marginTop: "var(--space-4)" }}>
              {org.support_types.map((type) => (
                <small key={type}>{type}</small>
              ))}
            </div>
          )}
          {org.research_fields && org.research_fields.length > 0 && (
            <>
              <h3 style={{ marginTop: "var(--space-5)" }}>
                {t("زمینه‌های پژوهشی|Research fields")}
              </h3>
              <div className="chip-wrap">
                {org.research_fields.map((field) => (
                  <span className="chip" key={field.code}>
                    {en ? field.name_en : field.name_fa}
                  </span>
                ))}
              </div>
            </>
          )}
        </section>
        <aside>
          <div className="panel">
            {org.short_name && (
              <div className="kv">
                <small>{t("نام کوتاه|Short name")}</small>
                <b>{org.short_name}</b>
              </div>
            )}
            <div className="kv">
              <small>{t("نوع|Type")}</small>
              <b>{org.organization_type || "—"}</b>
            </div>
            <div className="kv">
              <small>{t("کشور|Country")}</small>
              <b>
                {org.country_name_fa || org.country_name_en
                  ? en
                    ? org.country_name_en
                    : org.country_name_fa
                  : "—"}
              </b>
            </div>
            {org.city && (
              <div className="kv">
                <small>{t("شهر|City")}</small>
                <b>{org.city}</b>
              </div>
            )}
            {org.official_website && (
              <a
                href={org.official_website}
                target="_blank"
                rel="noopener noreferrer"
                className="primary"
                style={{ marginTop: "var(--space-5)" }}
              >
                <ExternalLink size={15} />
                {t("وب‌سایت رسمی|Official website")}
              </a>
            )}
            <Link
              href={`/${lang}/opportunities?organization=${org.id}`}
              className="outline"
              style={{ marginTop: "var(--space-3)" }}
            >
              {t("فرصت‌های فعال این سازمان|Active opportunities from this organization")}
            </Link>
            <Link
              href={`/${lang}/conferences?organization=${org.id}`}
              className="outline"
              style={{ marginTop: "var(--space-3)" }}
            >
              {t("همایش‌های این سازمان|Conferences from this organization")}
            </Link>
          </div>
        </aside>
      </div>
      {conferences.length > 0 && (
        <section className="conf-similar" aria-labelledby="org-conferences-heading">
          <div className="line">
            <h2 id="org-conferences-heading">{t("همایش‌های علمی این سازمان|Scientific conferences by this organization")}</h2>
            <Link className="more" href={`/${lang}/conferences?organization=${org.id}`}>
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
