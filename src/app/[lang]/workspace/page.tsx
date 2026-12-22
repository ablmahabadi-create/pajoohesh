import type { Metadata } from "next";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  CalendarDays,
  Folder,
  ListChecks,
  NotebookPen,
  Scale,
  Search,
} from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "میزکار من | My workspace",
};

const SECTIONS = [
  { href: "/workspace/saved", Icon: Bookmark, label: "ذخیره‌ها|Saved" },
  { href: "/workspace/folders", Icon: Folder, label: "پوشه‌ها|Folders" },
  { href: "/workspace/compare", Icon: Scale, label: "مقایسه|Compare" },
  { href: "/workspace/notes", Icon: NotebookPen, label: "یادداشت‌ها|Notes" },
  { href: "/workspace/planner", Icon: ListChecks, label: "برنامه‌ریز|Planner" },
  { href: "/workspace/calendar", Icon: CalendarDays, label: "تقویم|Calendar" },
  { href: "/workspace/watchlist", Icon: Bell, label: "دیده‌بان|Watchlist" },
  { href: "/workspace/searches", Icon: Search, label: "جست‌وجوهای ذخیره‌شده|Saved searches" },
  { href: "/workspace/notifications", Icon: Bell, label: "اعلان‌ها|Notifications" },
];

export default async function WorkspacePage({ params }: PageProps<"/[lang]/workspace">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell lang={lang} crumbs={[{ label: t("میزکار من|My workspace") }]}>
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("میزکار من|My workspace")}
        desc={t(
          "ذخیره‌ها، مقایسه‌ها، یادداشت‌ها و دیده‌بان‌های شخصی شما؛ همه در یک جا با حساب پژوه‌نما.|Your saved items, comparisons, notes and watchlists — all in one place with your PajouhNama account.",
        )}
      />
      <WorkspaceGate
        lang={lang}
        title={t("میزکار با حساب کاربری فعال می‌شود|The workspace opens with an account")}
        desc={t(
          "پس از ورود، ذخیره‌کردن فرصت‌ها، ساخت پوشه، ثبت یادداشت و تنظیم دیده‌بان از همین بخش انجام می‌شود.|After signing in you can save opportunities, build folders, keep notes and set watchlists from here.",
        )}
      />
      <div className="grid">
        {SECTIONS.map(({ href, Icon, label }) => (
          <Link className="card ws-card" key={href} href={`/${lang}${href}`}>
            <span className="stat-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <h2>{t(label)}</h2>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
