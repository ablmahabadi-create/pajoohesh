import type { Metadata } from "next";
import { Bell } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "اعلان‌ها | Notifications",
};

export default async function NotificationsPage({ params }: PageProps<"/[lang]/workspace/notifications">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("اعلان‌ها|Notifications") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("اعلان‌ها|Notifications")}
        desc={t("اعلان‌های دیده‌بان و تغییرات فرصت‌ها.|Watch alerts and opportunity updates.")}
      />
      <WorkspaceGate lang={lang} title={t("اعلان‌ها|Notifications")} />
    </PageShell>
  );
}
