import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { EmptyState } from "@/components/EmptyState";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function AlertsPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("میز کار پژوهشی|Research Workspace")}
          title={t("هشدارها و اعلان‌ها|Research Alerts")}
          desc={t(
            "مدیریت اعلان‌های ددلاین، تغییر در اولویت‌های پژوهشی و گرنت‌های جدید|Manage deadline alerts, research priority updates, and new grant announcements."
          )}
        />
        <WorkspaceGate lang={lang} title={t("هشدارها|Alerts")}>
          <div style={{ marginTop: "24px" }}>
            <EmptyState
              lang={lang}
              title={t("هیچ هشدار فعالی وجود ندارد|No active alerts")}
              description={t(
                "با ذخیره جستجوها یا نشانه‌گذاری فرصت‌ها، اعلان‌های تغییرات در اینجا نمایش داده می‌شوند.|Saved searches and bookmarked opportunities will trigger alerts here."
              )}
              resetUrl={`/${lang}/opportunities`}
              resetText={t("مرور فرصت‌های پژوهشی|Browse Opportunities")}
            />
          </div>
        </WorkspaceGate>
      </div>
    </PageShell>
  );
}
