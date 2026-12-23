import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { NotificationsContent } from "@/components/workspace/NotificationsContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "اعلان‌ها | Notifications",
};

export default async function NotificationsPage({
  params,
}: PageProps<"/[lang]/workspace/notifications">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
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
        eyebrow={t("میزکار|Workspace")}
        title={t("اعلان‌ها|Notifications")}
        desc={t(
          "اعلان‌های واقعی حساب شما با علامت‌گذاری خوانده‌شده و «خواندن همه».|Your account's real notifications with read toggles and a mark-all-read action.",
        )}
      />
      <WorkspaceShell lang={lang} active="notifications" gateTitle={t("اعلان‌ها|Notifications")}>
        <NotificationsContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
