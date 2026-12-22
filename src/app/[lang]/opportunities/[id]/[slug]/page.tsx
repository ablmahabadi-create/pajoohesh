import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Landmark,
  MapPin,
  Wallet,
} from "lucide-react";
import { SiteShell, formatDate } from "../../../../../components/SiteShell";
import {
  localizeTitle,
  type OpportunityDetail,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "جزئیات فرصت | Opportunity details",
};

export default async function OpportunityDetailPage({
  params,
}: PageProps<"/[lang]/opportunities/[id]/[slug]">) {
  const { lang, id } = await params;
  const en = lang === "en";
  const Arrow = en ? ArrowRight : ArrowLeft;
  const result = await serverFetch<OpportunityDetail>(`/opportunities/${id}/`, {
    revalidate: 60,
  });
  if (!result.ok && result.status === 404) notFound();

  const item = result.ok ? result.data : null;
  const amount = item
    ? item.maximum_amount || item.fixed_amount || item.minimum_amount || null
    : null;

  return (
    <SiteShell lang={lang}>
      <Link className="breadcrumb" href={`/${lang}/opportunities`}>
        <Arrow size={16} />
        {en ? "All opportunities" : "همه فرصت‌ها"}
      </Link>
      {!item ? (
        <div className="notice" role="alert">
          <strong>{en ? "API unavailable" : "API در دسترس نیست"}</strong>
          <p>{result.ok ? "" : result.message}</p>
        </div>
      ) : (
        <article className="detail">
          <header className="detail-hero">
            <div className="line">
              <div className="chip-wrap">
                <span className="badge accent">
                  {item.opportunity_type || item.record_type || "—"}
                </span>
                <span className="badge info">
                  {item.derived_acceptance_status || item.acceptance_status || "—"}
                </span>
                {item.validity_status && (
                  <span className="badge">{item.validity_status}</span>
                )}
              </div>
            </div>
            <h1>{localizeTitle(item, lang)}</h1>
            <p className="muted">
              {item.organization_names?.join(" · ") || "—"}
              {item.country_names?.length
                ? ` · ${item.country_names
                    .map((c) => (en ? c.name_en : c.name_fa))
                    .join(", ")}`
                : ""}
            </p>
            {item.summary && <p>{item.summary}</p>}
            <dl className="meta">
              <div>
                <dt>
                  <CalendarClock size={14} /> {en ? "Next deadline" : "مهلت بعدی"}
                </dt>
                <dd>{formatDate(item.next_deadline, lang)}</dd>
              </div>
              <div>
                <dt>
                  <Wallet size={14} /> {en ? "Funding" : "مبلغ حمایت"}
                </dt>
                <dd>
                  {amount ? `${amount} ${item.currency || ""}` : "—"}
                </dd>
              </div>
              <div>
                <dt>
                  <Landmark size={14} /> {en ? "Published" : "تاریخ انتشار"}
                </dt>
                <dd>{formatDate(item.publication_date, lang)}</dd>
              </div>
              <div>
                <dt>
                  <Building2 size={14} /> {en ? "Sponsors" : "حامیان"}
                </dt>
                <dd>{item.organization_names?.length || 0}</dd>
              </div>
            </dl>
          </header>

          {item.main_objective && (
            <section>
              <h2>{en ? "Main objective" : "هدف اصلی"}</h2>
              <p>{item.main_objective}</p>
            </section>
          )}

          {item.description && (
            <section>
              <h2>{en ? "Description" : "توضیحات"}</h2>
              <p>{item.description}</p>
            </section>
          )}

          {item.eligibility_criteria?.length ? (
            <section>
              <h2>
                <CheckCircle2 size={18} /> {en ? "Eligibility" : "شرایط متقاضی"}
              </h2>
              <ul>
                {item.eligibility_criteria.map((c) => (
                  <li key={c.id}>
                    <strong>{c.criterion_title}</strong>
                    {c.value ? `: ${c.value}` : ""}
                    {c.mandatory ? (
                      <span className="badge accent" style={{ marginInlineStart: 8 }}>
                        {en ? "Mandatory" : "الزامی"}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {item.date_events?.length ? (
            <section>
              <h2>
                <CalendarClock size={18} /> {en ? "Important dates" : "تاریخ‌های مهم"}
              </h2>
              <ul>
                {item.date_events.map((d) => (
                  <li key={d.id}>
                    <strong>{d.label}</strong>: {formatDate(d.normalized_value, lang)}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {item.country_names?.length ? (
            <section>
              <h2>
                <MapPin size={18} /> {en ? "Countries" : "کشورها"}
              </h2>
              <div className="chip-wrap">
                {item.country_names.map((c) => (
                  <Link
                    className="chip"
                    key={c.iso_code}
                    href={`/${lang}/opportunities?country=${encodeURIComponent(c.iso_code)}`}
                  >
                    {en ? c.name_en : c.name_fa}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <div className="actions-row">
            {item.official_url && (
              <a
                className="primary"
                href={item.official_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={17} />
                {en ? "Official source" : "مرجع رسمی"}
              </a>
            )}
            <Link className="outline" href={`/${lang}/opportunities`}>
              {en ? "Back to list" : "بازگشت به فهرست"}
            </Link>
          </div>
        </article>
      )}
    </SiteShell>
  );
}
