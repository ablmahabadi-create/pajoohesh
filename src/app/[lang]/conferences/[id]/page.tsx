import { notFound } from "next/navigation";
import Link from "next/link";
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
  const title = typeof conf.title === "string" ? conf.title : conf.title?.[lang] || conf.title?.fa || conf.title?.en || "Conference";

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("همایش و کنفرانس علمی|Academic Conference")}
          title={title}
          desc={`${conf.city || ""} ${conf.country || ""}`.trim() || undefined}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "32px", marginTop: "32px" }}>
          <div className="editorial-card" style={{ padding: "32px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--navy-deep)", marginBottom: "16px" }}>
              {t("محورها و معرفی رویداد|Aims & Scope")}
            </h2>
            <div style={{ lineHeight: 1.8, color: "var(--ink)" }}>
              <p>{conf.description || t("اطلاعات تکمیلی برای این همایش ثبت نشده است.|No detailed description provided.")}</p>
            </div>
          </div>
          <div>
            <div className="editorial-card" style={{ padding: "24px", position: "sticky", top: "100px" }}>
              <div style={{ marginBottom: "16px" }}>
                <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>{t("مهلت ارسال مقالات|Submission Deadline")}</div>
                <div style={{ fontWeight: 700, marginTop: "4px" }}>
                  {conf.submission_deadline ? formatDate(conf.submission_deadline, lang) : t("تعیین‌نشده|TBD")}
                </div>
              </div>
              <div style={{ borderTop: "1px solid var(--line)", paddingTop: "16px", marginBottom: "24px" }}>
                <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>{t("تاریخ برگزاری|Conference Dates")}</div>
                <div style={{ fontWeight: 700, marginTop: "4px" }}>
                  {conf.start_date ? formatDate(conf.start_date, lang) : "—"} {conf.end_date ? ` تا ${formatDate(conf.end_date, lang)}` : ""}
                </div>
              </div>
              {conf.website_url && (
                <a
                  href={conf.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{
                    display: "block",
                    textAlign: "center",
                    background: "var(--amber-primary)",
                    color: "#fff",
                    fontWeight: 600,
                    borderRadius: "10px",
                    padding: "12px",
                    textDecoration: "none"
                  }}
                >
                  {t("سایت رسمی رویداد|Official Website")}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
