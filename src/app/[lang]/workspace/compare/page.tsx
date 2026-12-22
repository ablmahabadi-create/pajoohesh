import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "مقایسه | Compare",
};

export default async function ComparePage({ params }: PageProps<"/[lang]/workspace/compare">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("مقایسه|Compare") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("مقایسه|Compare")}
        desc={t("مقایسه شرایط، مبالغ و مهلت چند فرصت کنار هم.|Compare requirements, amounts and deadlines side by side.")}
      />
      <WorkspaceGate lang={lang} title={t("مقایسه|Compare")} />
    </PageShell>
  );
}
