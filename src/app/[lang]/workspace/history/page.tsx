import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { HistoryContent } from "@/components/workspace/HistoryContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "تاریخچه | History",
};

export default async function HistoryPage({ params }: PageProps<"/[lang]/workspace/history">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("تاریخچه|History") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("میزکار|Workspace")}
        title={t("تاریخچه فعالیت‌ها|Activity history")}
        desc={t(
          "تاریخچه واقعی جست‌وجوهای شما با اجرای دوباره و پاک‌سازی کامل.|Your real search history with re-run links and a clear-all action.",
        )}
      />
      <WorkspaceShell lang={lang} active="history" gateTitle={t("تاریخچه|History")}>
        <HistoryContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
