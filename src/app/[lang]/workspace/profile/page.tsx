import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function ProfilePage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("میز کار پژوهشی|Research Workspace")}
        title={t("پروفایل آکادمیک پژوهشگر|Academic Researcher Profile")}
        desc={t(
          "مشخصات علمی، وابستگی سازمانی، شناسه‌های بین‌المللی و حوزه‌های تخصصی|Academic credentials, institutional affiliation, international IDs, and specialized domains.",
        )}
      />
      <WorkspaceGate lang={lang} title={t("پروفایل آکادمیک|Academic Profile")}>
        <div className="panel-stack">
          <div className="card-grid">
            <div className="panel">
              <h3 className="panel-title">
                {t("اطلاعات فردی و دانشگاهی|Personal & Academic Details")}
              </h3>
              <div className="panel-stack">
                <div>
                  <strong>{t("نام و نام خانوادگی|Full Name")}:</strong> —
                </div>
                <div>
                  <strong>{t("وابستگی دانشگاهی|Affiliation")}:</strong> —
                </div>
                <div>
                  <strong>{t("مرتبه علمی|Academic Rank")}:</strong> —
                </div>
                <div>
                  <strong>{t("پست الکترونیک سازمانی|Institutional Email")}:</strong>{" "}
                  —
                </div>
              </div>
            </div>
            <div className="panel">
              <h3 className="panel-title">
                {t("شناسه‌های بین‌المللی و شاخص‌ها|Identifiers & Metrics")}
              </h3>
              <div className="panel-stack">
                <div>
                  <strong>ORCID iD:</strong> —
                </div>
                <div>
                  <strong>Scopus Author ID:</strong> —
                </div>
                <div>
                  <strong>Google Scholar:</strong> —
                </div>
                <div>
                  <strong>{t("حوزه تخصصی اصلی|Primary Field")}:</strong>{" "}
                  {t("مهندسی مکانیک|Mechanical Engineering")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </WorkspaceGate>
    </PageShell>
  );
}
