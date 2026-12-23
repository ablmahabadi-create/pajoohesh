import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { PlannerContent } from "@/components/workspace/PlannerContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "برنامه‌ریز | Planner",
};

export default async function PlannerPage({ params }: PageProps<"/[lang]/workspace/planner">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("برنامه‌ریز|Planner") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("میزکار|Workspace")}
        title={t("برنامه‌ریز|Planner")}
        desc={t(
          "وظایف و یادآورهای واقعی حساب شما: وضعیت، اولویت، سررسید و پیوند به فرصت.|Your account's real tasks and reminders: status, priority, due date and opportunity links.",
        )}
      />
      <WorkspaceShell lang={lang} active="planner" gateTitle={t("برنامه‌ریز|Planner")}>
        <PlannerContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
