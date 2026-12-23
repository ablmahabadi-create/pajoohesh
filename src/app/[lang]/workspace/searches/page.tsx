import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SearchesContent } from "@/components/workspace/SearchesContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "جست‌وجوهای ذخیره‌شده | Saved searches",
};

export default async function SearchesPage({ params }: PageProps<"/[lang]/workspace/searches">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("جست‌وجوهای ذخیره‌شده|Saved searches") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("میزکار|Workspace")}
        title={t("جست‌وجوهای ذخیره‌شده|Saved searches")}
        desc={t(
          "اجرای دوباره جست‌وجوها با همان فیلترها، فعال/غیرفعال‌سازی و مدیریت آن‌ها.|Run searches again with their exact filters, and manage activation and cleanup.",
        )}
      />
      <WorkspaceShell lang={lang} active="searches" gateTitle={t("جست‌وجوهای ذخیره‌شده|Saved searches")}>
        <SearchesContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
