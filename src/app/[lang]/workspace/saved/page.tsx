import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "ذخیره‌ها | Saved",
};

export default async function SavedPage({ params }: PageProps<"/[lang]/workspace/saved">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("ذخیره‌ها|Saved") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("ذخیره‌ها|Saved")}
        desc={t("فرصت‌هایی که برای مرور بعدی ذخیره کرده‌اید.|Opportunities you saved to revisit later.")}
      />
      <WorkspaceGate lang={lang} title={t("ذخیره‌ها|Saved")} />
    </PageShell>
  );
}
