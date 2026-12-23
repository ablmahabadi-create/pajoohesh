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
          <p>
            {item.problem_statement ||
              t("توضیحات تکمیلی برای این نیاز ثبت نشده است.|No detailed description provided.")}
          </p>
        </section>
        <aside>
          <div className="panel">
            <div style={{ marginBottom: "var(--space-4)" }}>
              <span className="badge">{item.status || t("فعال|Active")}</span>
            </div>
            <div className="kv">
              <small>{t("مهلت ارسال طرح‌نامه|Submission Deadline")}</small>
              <b>
                {item.deadline
                  ? formatDate(item.deadline, lang)
                  : t("تعیین‌نشده|Open / Unspecified")}
              </b>
            </div>
            <Link
              href={`/${lang}/workspace/planner?needId=${item.id}`}
              className="primary"
              style={{ marginTop: "var(--space-5)" }}
            >
              {t("ثبت پروپوزال پیشنهادی|Submit Proposal")}
            </Link>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
