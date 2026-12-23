import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function SettingsPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("میز کار پژوهشی|Research Workspace")}
          title={t("تنظیمات کاربری و میز کار|Workspace Settings")}
          desc={t(
            "تنظیمات زبان، ترجیحات اعلان‌های ایمیلی، تناوب یادآوری ددلاین‌ها و حریم خصوصی|Language options, email notification preferences, deadline reminder cadence, and privacy settings."
          )}
        />
        <WorkspaceGate lang={lang} title={t("تنظیمات|Settings")}>
          <div className="editorial-card" style={{ padding: "32px", marginTop: "24px", maxWidth: "720px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--navy-deep)", marginBottom: "20px" }}>
              {t("ترجیحات اطلاع‌رسانی|Notification Preferences")}
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px", fontSize: "14px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                <input type="checkbox" defaultChecked />
                <span>{t("ارسال ایمیل یادآوری ۳ روز قبل از ددلاین‌ها|Send reminder email 3 days before deadlines")}</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                <input type="checkbox" defaultChecked />
                <span>{t("اطلاع‌رسانی گرنت‌ها و اولویت‌های منطبق با تخصص من|Notify on new grants and calls matching my specialty")}</span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                <input type="checkbox" />
                <span>{t("گزارش ماهانه پایش علم و فناوری مکانیک|Monthly mechanical engineering research briefing")}</span>
              </label>
            </div>
          </div>
        </WorkspaceGate>
      </div>
    </PageShell>
  );
}
