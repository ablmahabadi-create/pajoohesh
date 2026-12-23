import { notFound } from "next/navigation";
import Link from "next/link";
import { PageShell, PageHead } from "@/components/PageShell";
import { serverFetch } from "@/lib/server-api";
import { ResearchNeed, localizeTitle } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string; id: string }>;
}

function renderList(value: unknown, en: boolean) {
  if (!Array.isArray(value) || value.length === 0) return null;
  return (
    <ul>
      {value.map((item, index) => (
        <li key={index}>{typeof item === "string" ? item : JSON.stringify(item)}</li>
      ))}
    </ul>
  );
}

export default async function NeedDetailPage({ params }: PageProps) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = tr(en);

  const res = await serverFetch<ResearchNeed>(`/needs/${id}/`);
  if (!res.ok || !res.data) {
    notFound();
  }
  const item = res.data;
  const title = localizeTitle(item, lang);

  const contact = item.public_contact || {};
  const funding = item.funding_information || {};

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("نیاز پژوهشی|Research Need")}
        title={title}
        desc={
          item.official_id
            ? `${t("کد رهگیری:|Ref Code:")} ${item.official_id}`
            : undefined
        }
      />
      <div className="detail-layout">
        <section className="panel">
          <h2 className="panel-title">
            {t("شرح نیاز و مشخصات علمی|Problem Statement & Scope")}
          </h2>
          {item.problem_statement && <p>{item.problem_statement}</p>}
          {item.background && (
            <>
              <h3>{t("پیشینه|Background")}</h3>
              <p>{item.background}</p>
            </>
          )}
          {item.necessity && (
            <>
              <h3>{t("ضرورت|Necessity")}</h3>
              <p>{item.necessity}</p>
            </>
          )}
          {item.main_objective && (
            <>
              <h3>{t("هدف اصلی|Main objective")}</h3>
              <p>{item.main_objective}</p>
            </>
          )}
          {renderList(item.expected_outputs || item.expected_results, en) && (
            <>
              <h3>{t("خروجی مورد انتظار|Expected outputs")}</h3>
              {renderList(item.expected_outputs || item.expected_results, en)}
            </>
          )}
          {item.applications_of_results && (
            <>
              <h3>{t("کاربرد نتایج|Applications of results")}</h3>
              <p>{item.applications_of_results}</p>
            </>
          )}
          {item.summary && <p>{item.summary}</p>}
        </section>
        <aside>
          <div className="panel">
            <div style={{ marginBottom: "var(--space-4)" }}>
              <span className="badge">{item.status || item.validity_status || t("فعال|Active")}</span>
              {item.priority && <span className="badge">{item.priority}</span>}
            </div>
            <div className="kv">
              <small>{t("سازمان متقاضی|Requesting organization")}</small>
              <b>{item.organization_name || "—"}</b>
            </div>
            <div className="kv">
              <small>{t("رشته اصلی|Main discipline")}</small>
              <b>{item.main_discipline_name || "—"}</b>
            </div>
            <div className="kv">
              <small>{t("تخصص لازم|Required expertise")}</small>
              <b>
                {[
                  item.required_research_type,
                  item.required_degree,
                  item.career_stage,
                  item.suitable_for_masters ? t("کارشناسی ارشد|Master's") : null,
                  item.suitable_for_phd ? t("دکتری|PhD") : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </b>
            </div>
            <div className="kv">
              <small>{t("مهلت ارسال طرح‌نامه|Submission deadline")}</small>
              <b>
                {item.deadline
                  ? formatDate(item.deadline, lang)
                  : t("تعیین‌نشده|Open / Unspecified")}
              </b>
            </div>
            <div className="kv">
              <small>{t("وضعیت بودجه|Funding status")}</small>
              <b>{item.funding_status || "—"}</b>
            </div>
            {Object.keys(funding).length > 0 && (
              <div className="kv">
                <small>{t("بودجه|Budget")}</small>
                <b>{JSON.stringify(funding)}</b>
              </div>
            )}
            {item.expression_of_interest_url && (
              <a
                href={item.expression_of_interest_url}
                target="_blank"
                rel="noopener noreferrer"
                className="primary"
                style={{ marginTop: "var(--space-5)" }}
              >
                {t("نحوه ارسال پروپوزال|How to submit a proposal")}
              </a>
            )}
            {contact && Object.keys(contact).length > 0 && (
              <div className="kv">
                <small>{t("منابع و تماس|Resources & contact")}</small>
                <b>{JSON.stringify(contact)}</b>
              </div>
            )}
            <Link
              href={`/${lang}/workspace/planner?needId=${item.id}`}
              className="outline"
              style={{ marginTop: "var(--space-3)" }}
            >
              {t("ثبت پروپوزال پیشنهادی|Submit proposal")}
            </Link>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
