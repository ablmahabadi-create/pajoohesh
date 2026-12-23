import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { FoldersContent } from "@/components/workspace/FoldersContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "پوشه‌ها | Folders",
};

export default async function FoldersPage({ params }: PageProps<"/[lang]/workspace/folders">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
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
        eyebrow={t("میزکار|Workspace")}
        title={t("پوشه‌ها|Folders")}
        desc={t(
          "ساخت، نام‌گذاری و پاک‌سازی پوشه‌ها و انتقال فرصت‌های ذخیره‌شده میان آن‌ها.|Create, rename and clean up folders, and move saved opportunities between them.",
        )}
      />
      <WorkspaceShell lang={lang} active="folders" gateTitle={t("پوشه‌ها|Folders")}>
        <FoldersContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
