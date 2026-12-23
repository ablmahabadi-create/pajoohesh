import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { DashboardContent } from "@/components/workspace/DashboardContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "میزکار من | My workspace",
};

export default async function WorkspacePage({ params }: PageProps<"/[lang]/workspace">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
  return (
    <PageShell lang={lang} crumbs={[{ label: t("میزکار من|My workspace") }]}>
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("میزکار من|My workspace")}
        desc={t(
          "نمای کلی میزکار پژوهشگر: مهلت‌ها، وظایف، ذخیره‌ها و اعلان‌های واقعی حساب شما.|The researcher dashboard: your account's real deadlines, tasks, saved items and notifications.",
        )}
      />
      <WorkspaceShell lang={lang} active="overview">
        <DashboardContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
