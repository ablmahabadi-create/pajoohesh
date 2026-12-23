import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { SettingsClient } from "@/components/account/SettingsClient";
import { SecurityClient } from "@/components/account/SecurityClient";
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
        title={t("تنظیمات حساب|Account settings")}
        desc={t("زبان، تقویم، اعلان‌ها، حریم خصوصی و نشست را مدیریت کنید.|Manage language, calendar, notifications, privacy and sessions.")}
      />
      <WorkspaceGate lang={lang} title={t("تنظیمات|Settings")}>
        <SettingsClient lang={lang} />
        <SecurityClient lang={lang} />
      </WorkspaceGate>
    </PageShell>
  );
}
