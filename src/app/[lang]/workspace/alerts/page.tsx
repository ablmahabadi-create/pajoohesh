import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { AlertsContent } from "@/components/workspace/AlertsContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "هشدارها | Alert rules",
};

export default async function AlertsPage({ params }: PageProps<"/[lang]/workspace/alerts">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("هشدارها|Alert rules") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("میزکار|Workspace")}
        title={t("هشدارها و اعلان‌ها|Research alerts")}
        desc={t(
          "قوانین هشدار روی جست‌وجوهای ذخیره‌شده: چه رویدادی، با چه دوره‌ای و از کدام کانال.|Alert rules over saved searches: which events, at which frequency and channel.",
        )}
      />
      <WorkspaceShell lang={lang} active="alerts" gateTitle={t("هشدارها|Alerts")}>
        <AlertsContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
