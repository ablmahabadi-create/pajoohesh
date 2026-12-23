import type { Metadata } from "next";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { CalendarContent } from "@/components/workspace/CalendarContent";
import { makeT } from "@/lib/discovery";

export const metadata: Metadata = {
  title: "تقویم میزکار | Workspace calendar",
};

export default async function CalendarPage({ params }: PageProps<"/[lang]/workspace/calendar">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);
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
        eyebrow={t("میزکار|Workspace")}
        title={t("تقویم|Calendar")}
        desc={t(
          "نمای ماهانه مهلت‌ها و رویدادهای شخصی (تقویم جلالی و میلادی) با خروجی ICS.|A monthly view of deadlines and personal events (Jalali and Gregorian) with ICS export.",
        )}
      />
      <WorkspaceShell lang={lang} active="calendar" gateTitle={t("تقویم|Calendar")}>
        <CalendarContent lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
