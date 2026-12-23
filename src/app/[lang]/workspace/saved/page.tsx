import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SavedContent } from "@/components/workspace/SavedContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "ذخیره‌ها | Saved",
};

export default async function SavedPage({ params }: PageProps<"/[lang]/workspace/saved">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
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
        eyebrow={t("میزکار|Workspace")}
        title={t("ذخیره‌ها|Saved")}
        desc={t(
          "فرصت‌های ذخیره‌شده حساب شما با وضعیت شخصی، مهلت شخصی، پوشه‌بندی و فیلتر منقضی‌ها.|Your account's saved opportunities with personal status, personal deadline, folders and an expired filter.",
        )}
      />
      <WorkspaceShell lang={lang} active="saved" gateTitle={t("ذخیره‌ها|Saved")}>
        <SavedContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
