import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { EmptyState } from "@/components/EmptyState";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function HistoryPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("میز کار پژوهشی|Research Workspace")}
          title={t("تاریخچه فعالیت‌ها|Activity History")}
          desc={t(
            "سوابق فرصت‌های مشاهده‌شده، جستجوهای انجام‌شده و فایل‌های دریافت‌شده|Log of viewed opportunities, executed searches, and exported files."
          )}
        />
        <WorkspaceGate lang={lang} title={t("تاریخچه فعالیت‌ها|Activity History")}>
          <div style={{ marginTop: "24px" }}>
            <EmptyState
              lang={lang}
              title={t("هنوز فعالیتی ثبت نشده است|No activity recorded yet")}
              description={t(
                "با مرور فرصت‌ها، نیازهای پژوهشی و اطلس، تاریخچه تعاملات شما در این بخش نگهداری می‌شود.|Browsing opportunities, research needs, and atlas entities will record your activity here."
              )}
              resetUrl={`/${lang}/opportunities`}
              resetText={t("مرور فرصت‌ها|Browse Opportunities")}
            />
          </div>
        </WorkspaceGate>
      </div>
    </PageShell>
  );
}
