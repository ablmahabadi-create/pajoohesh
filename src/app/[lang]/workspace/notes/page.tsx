import type { Metadata } from "next";
import { NotebookPen } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "یادداشت‌ها | Notes",
};

export default async function NotesPage({ params }: PageProps<"/[lang]/workspace/notes">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("یادداشت‌ها|Notes") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("یادداشت‌ها|Notes")}
        desc={t("یادداشت‌های شخصی روی هر فرصت یا نیاز پژوهشی.|Personal notes attached to each opportunity or need.")}
      />
      <WorkspaceGate lang={lang} title={t("یادداشت‌ها|Notes")} />
    </PageShell>
  );
}
