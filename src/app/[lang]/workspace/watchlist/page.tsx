import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { WatchlistContent } from "@/components/workspace/WatchlistContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "دیده‌بان | Watchlist",
};

export default async function WatchlistPage({ params }: PageProps<"/[lang]/workspace/watchlist">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("دیده‌بان|Watchlist") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("میزکار|Workspace")}
        title={t("دیده‌بان|Watchlist")}
        desc={t(
          "دیده‌بانی سازمان‌ها، رشته‌ها، کشورها و برنامه‌های حمایتی با اعلان تغییرات.|Watch organizations, disciplines, countries and support programs with change notifications.",
        )}
      />
      <WorkspaceShell lang={lang} active="watchlist" gateTitle={t("دیده‌بان|Watchlist")}>
        <WatchlistContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
