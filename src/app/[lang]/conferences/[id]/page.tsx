import { notFound } from "next/navigation";
import { PageShell, PageHead } from "@/components/PageShell";
import { serverFetch } from "@/lib/server-api";
import { formatDate } from "@/lib/format";
import { tr } from "../../../catalog";

interface ConferenceDetail {
  id: string | number;
  title: Record<string, string> | string;
  description?: string;
  start_date?: string;
  end_date?: string;
  submission_deadline?: string;
  city?: string;
  country?: string;
  website_url?: string;
}

interface PageProps {
  params: Promise<{ lang: string; id: string }>;
}

export default async function ConferenceDetailPage({ params }: PageProps) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = tr(en);

  const res = await serverFetch<ConferenceDetail>(`/conferences/${id}/`);
  if (!res.ok || !res.data) {
    notFound();
  }
  const conf = res.data;
  const title =
    typeof conf.title === "string"
      ? conf.title
      : conf.title?.[lang] || conf.title?.fa || conf.title?.en || "Conference";

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("همایش و کنفرانس علمی|Academic Conference")}
        title={title}
        desc={`${conf.city || ""} ${conf.country || ""}`.trim() || undefined}
      />
      <div className="detail-layout">
        <section className="panel">
          <h2 className="panel-title">{t("محورها و معرفی رویداد|Aims & Scope")}</h2>
          <p>
            {conf.description ||
              t("اطلاعات تکمیلی برای این همایش ثبت نشده است.|No detailed description provided.")}
          </p>
        </section>
        <aside>
          <div className="panel">
            <div className="kv">
              <small>{t("مهلت ارسال مقالات|Submission Deadline")}</small>
              <b>
                {conf.submission_deadline
                  ? formatDate(conf.submission_deadline, lang)
                  : t("تعیین‌نشده|TBD")}
              </b>
            </div>
            <div className="kv">
              <small>{t("تاریخ برگزاری|Conference Dates")}</small>
              <b>
                {conf.start_date ? formatDate(conf.start_date, lang) : "—"}{" "}
                {conf.end_date ? ` — ${formatDate(conf.end_date, lang)}` : ""}
              </b>
            </div>
            {conf.website_url && (
              <a
                href={conf.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="primary"
                style={{ marginTop: "var(--space-5)" }}
              >
                {t("سایت رسمی رویداد|Official Website")}
              </a>
            )}
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
