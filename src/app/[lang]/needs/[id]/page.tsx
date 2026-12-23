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

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("نیاز پژوهشی|Research Need")}
          title={title}
          desc={item.official_id ? `${t("کد رهگیری:|Ref Code:")} ${item.official_id}` : undefined}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "32px", marginTop: "32px" }}>
          <div className="editorial-card" style={{ padding: "32px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--navy-deep)", marginBottom: "16px" }}>
              {t("شرح نیاز و مشخصات علمی|Problem Statement & Scope")}
            </h2>
            <div style={{ lineHeight: 1.8, color: "var(--ink)" }}>
              <p>{item.problem_statement || t("توضیحات تکمیلی برای این نیاز ثبت نشده است.|No detailed description provided.")}</p>
            </div>
          </div>
          <div>
            <div className="editorial-card" style={{ padding: "24px", position: "sticky", top: "100px" }}>
              <div style={{ marginBottom: "20px" }}>
                <span className="badge" style={{ background: "var(--amber-soft)", color: "var(--amber-primary)", fontWeight: 600, padding: "6px 12px", borderRadius: "6px" }}>
                  {item.status || t("فعال|Active")}
                </span>
              </div>
              <div style={{ borderTop: "1px solid var(--line)", paddingTop: "16px", marginBottom: "24px" }}>
                <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>{t("مهلت ارسال طرح‌نامه|Submission Deadline")}</div>
                <div style={{ fontWeight: 700, marginTop: "4px" }}>
                  {item.deadline ? formatDate(item.deadline, lang) : t("تعیین‌نشده|Open / Unspecified")}
                </div>
              </div>
              <Link
                href={`/${lang}/workspace/planner?needId=${item.id}`}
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
                {t("ثبت پروپوزال پیشنهادی|Submit Proposal")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
