import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { CompareContent } from "@/components/workspace/CompareContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "مقایسه | Compare",
};

export default async function ComparePage({ params }: PageProps<"/[lang]/workspace/compare">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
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
        eyebrow={t("میزکار|Workspace")}
        title={t("مقایسه|Compare")}
        desc={t(
          "مقایسه حداکثر سه فرصت با برجسته‌سازی تفاوت‌ها؛ مبالغ با ارز متفاوت جدا نمایش داده می‌شوند.",
          "Compare up to three opportunities with highlighted differences; mixed-currency amounts stay separate.",
        )}
      />
      <WorkspaceShell lang={lang} active="compare" gateTitle={t("مقایسه|Compare")}>
        <CompareContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
