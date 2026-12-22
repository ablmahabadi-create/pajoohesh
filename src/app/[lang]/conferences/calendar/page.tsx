import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "تقویم همایش‌ها | Conferences calendar",
};

const WEEKDAYS_FA = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ConferencesCalendarPage({
  params,
  searchParams,
}: PageProps<"/[lang]/conferences/calendar">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const str = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";

  // ?m=YYYY-MM navigates months; anything invalid falls back to the current month.
  const now = new Date();
  const param = /^\d{4}-(0[1-9]|1[0-2])$/.test(str("m")) ? str("m") : "";
  const view = param
    ? new Date(`${param}-01T00:00:00Z`)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const year = view.getUTCFullYear();
  const month = view.getUTCMonth();
  const monthLabel = new Intl.DateTimeFormat(en ? "en" : "fa-IR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(view);
  const altLabel = new Intl.DateTimeFormat(en ? "fa-IR" : "en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(view);

  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  // Persian week starts on Saturday; English week starts on Sunday.
  const offset = en
    ? new Date(Date.UTC(year, month, 1)).getUTCDay()
    : (new Date(Date.UTC(year, month, 1)).getUTCDay() + 1) % 7;
  const prev = new Date(Date.UTC(year, month - 1, 1));
  const next = new Date(Date.UTC(year, month + 1, 1));
  const monthKey = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  const todayKey = new Date().toISOString().slice(0, 10);
  const weekdays = en ? WEEKDAYS_EN : WEEKDAYS_FA;

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("همایش‌ها|Conferences"), href: `/${lang}/conferences` },
        { label: t("تقویم|Calendar") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("همایش‌ها|Conferences")}
        title={t("تقویم همایش‌ها|Conferences calendar")}
        desc={t(
          "رویدادها و مهلت‌های ماهانه؛ پس از فعال‌شدن ماژول همایش‌ها، مهلت‌های ثبت مقاله در همین تقویم نشان داده می‌شوند.|Monthly events and deadlines; once the conferences module is live, paper deadlines appear in this calendar.",
        )}
      />

      <section className="calendar-card">
        <div className="line">
          <h2>
            <CalendarDays size={20} aria-hidden="true" />
            {monthLabel} <small className="muted">({altLabel})</small>
          </h2>
          <div className="actions">
            <Link className="outline sm" href={`?m=${monthKey(prev)}`} aria-label={t("ماه قبل|Previous month")}>
              {t("ماه قبل|Previous")}
            </Link>
            <Link className="outline sm" href={`/${lang}/conferences/calendar`}>
              {t("ماه جاری|Today")}
            </Link>
            <Link className="outline sm" href={`?m=${monthKey(next)}`} aria-label={t("ماه بعد|Next month")}>
              {t("ماه بعد|Next")}
            </Link>
          </div>
        </div>
        <div className="cal-grid" role="grid" aria-label={monthLabel}>
          {weekdays.map((day) => (
            <div key={day} role="columnheader" className="cal-head">
              {day}
            </div>
          ))}
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`pad-${i}`} role="gridcell" className="cal-day empty" aria-hidden="true" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const iso = `${monthKey(view)}-${String(day).padStart(2, "0")}`;
            return (
              <div
                key={iso}
                role="gridcell"
                className={iso === todayKey ? "cal-day today" : "cal-day"}
              >
                <b>{day.toLocaleString(en ? "en" : "fa-IR")}</b>
              </div>
            );
          })}
        </div>
        <p className="muted">
          {t(
            "هنوز رویدادی در این ماه ثبت نشده است.|No events are scheduled in this month yet.",
          )}
        </p>
      </section>
    </PageShell>
  );
}
