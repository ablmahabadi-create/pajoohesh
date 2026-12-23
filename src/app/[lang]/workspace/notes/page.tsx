import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { NotesContent } from "@/components/workspace/NotesContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "یادداشت‌ها | Notes",
};

export default async function NotesPage({ params }: PageProps<"/[lang]/workspace/notes">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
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
        eyebrow={t("میزکار|Workspace")}
        title={t("یادداشت‌ها|Notes")}
        desc={t(
          "یادداشت‌های شخصی با اهمیت، گام بعدی و پیوند به فرصت مرتبط.|Personal notes with importance, next action and a link to the related opportunity.",
        )}
      />
      <WorkspaceShell lang={lang} active="notes" gateTitle={t("یادداشت‌ها|Notes")}>
        <NotesContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
