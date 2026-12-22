import type { Metadata } from "next";
import { BellRing } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "دیده‌بان | Watchlist",
};

export default async function WatchlistPage({ params }: PageProps<"/[lang]/workspace/watchlist">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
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
        eyebrow={t("حساب کاربری|Account")}
        title={t("دیده‌بان|Watchlist")}
        desc={t("دیده‌بان‌هایی که تغییرات فرصت‌ها را دنبال می‌کنند.|Watches that track changes to opportunities.")}
      />
      <WorkspaceGate lang={lang} title={t("دیده‌بان|Watchlist")} />
    </PageShell>
  );
}
