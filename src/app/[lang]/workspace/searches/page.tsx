import type { Metadata } from "next";
import { SearchCheck } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "جست‌وجوهای ذخیره‌شده | Saved searches",
};

export default async function SavedsearchesPage({ params }: PageProps<"/[lang]/workspace/searches">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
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
        eyebrow={t("حساب کاربری|Account")}
        title={t("جست‌وجوهای ذخیره‌شده|Saved searches")}
        desc={t("جست‌وجوهای فعلی شما برای اجرای دوباره.|Your current searches, ready to run again.")}
      />
      <WorkspaceGate lang={lang} title={t("جست‌وجوهای ذخیره‌شده|Saved searches")} />
    </PageShell>
  );
}
