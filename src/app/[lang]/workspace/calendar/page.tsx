import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "تقویم | Calendar",
};

export default async function CalendarPage({ params }: PageProps<"/[lang]/workspace/calendar">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("میزکار من|My workspace"), href: `/${lang}/workspace` },
        { label: t("تقویم|Calendar") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("تقویم|Calendar")}
        desc={t("مهلت‌ها و یادآوری‌ها در نمای ماهانه.|Deadlines and reminders in a monthly view.")}
      />
      <WorkspaceGate lang={lang} title={t("تقویم|Calendar")} />
    </PageShell>
  );
}
