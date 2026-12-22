import type { Metadata } from "next";
import { ListChecks } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "برنامه‌ریز | Planner",
};

export default async function PlannerPage({ params }: PageProps<"/[lang]/workspace/planner">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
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
        eyebrow={t("حساب کاربری|Account")}
        title={t("برنامه‌ریز|Planner")}
        desc={t("کارها و مراحل اقدام برای هر فرصت.|Tasks and next steps for each opportunity.")}
      />
      <WorkspaceGate lang={lang} title={t("برنامه‌ریز|Planner")} />
    </PageShell>
  );
}
