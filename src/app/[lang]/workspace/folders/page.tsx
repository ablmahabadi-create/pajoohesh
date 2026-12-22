import type { Metadata } from "next";
import { Folder } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "پوشه‌ها | Folders",
};

export default async function FoldersPage({ params }: PageProps<"/[lang]/workspace/folders">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("پوشه‌ها|Folders") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("پوشه‌ها|Folders")}
        desc={t("دسته‌بندی شخصی فرصت‌های ذخیره‌شده.|Personal groupings of your saved opportunities.")}
      />
      <WorkspaceGate lang={lang} title={t("پوشه‌ها|Folders")} />
    </PageShell>
  );
}
