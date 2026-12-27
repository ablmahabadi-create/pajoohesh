import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SettingsClient } from "@/components/account/SettingsClient";
import { SecurityClient } from "@/components/account/SecurityClient";
import { DataPrivacyClient } from "@/components/account/DataPrivacyClient";
import { makeT } from "@/lib/discovery";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function SettingsPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("میزکار پژوهشی|Research workspace")}
        title={t("تنظیمات حساب|Account settings")}
        desc={t("زبان، تقویم، اعلان‌ها، حریم خصوصی و نشست را مدیریت کنید.|Manage language, calendar, notifications, privacy and sessions.")}
      />
      <WorkspaceShell lang={lang} active="settings" gateTitle={t("تنظیمات|Settings")}>
        <SettingsClient lang={lang} />
        <SecurityClient lang={lang} />
        <DataPrivacyClient lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
