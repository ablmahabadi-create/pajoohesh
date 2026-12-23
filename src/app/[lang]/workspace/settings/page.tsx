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
      <PageHead
        en={en}
        eyebrow={t("میز کار پژوهشی|Research Workspace")}
        title={t("تنظیمات کاربری و میز کار|Workspace Settings")}
        desc={t(
          "تنظیمات زبان، ترجیحات اعلان‌های ایمیلی، تناوب یادآوری ددلاین‌ها و حریم خصوصی|Language options, email notification preferences, deadline reminder cadence, and privacy settings.",
        )}
      />
      <WorkspaceGate lang={lang} title={t("تنظیمات|Settings")}>
        <div className="panel" style={{ maxWidth: "var(--container-narrow)" }}>
          <h3 className="panel-title">
            {t("ترجیحات اطلاع‌رسانی|Notification Preferences")}
          </h3>
          <div className="panel-stack">
            <label className="check-row">
              <input type="checkbox" defaultChecked />
              <span>
                {t(
                  "ارسال ایمیل یادآوری ۳ روز قبل از ددلاین‌ها|Send reminder email 3 days before deadlines",
                )}
              </span>
            </label>
            <label className="check-row">
              <input type="checkbox" defaultChecked />
              <span>
                {t(
                  "اطلاع‌رسانی گرنت‌ها و اولویت‌های منطبق با تخصص من|Notify on new grants and calls matching my specialty",
                )}
              </span>
            </label>
            <label className="check-row">
              <input type="checkbox" />
              <span>
                {t(
                  "گزارش ماهانه پایش علم و فناوری مکانیک|Monthly mechanical engineering research briefing",
                )}
              </span>
            </label>
          </div>
        </div>
      </WorkspaceGate>
    </PageShell>
  );
}
