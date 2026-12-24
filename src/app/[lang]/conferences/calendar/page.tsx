import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Download, List } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { serverFetch } from "@/lib/server-api";
import { buildQuery, type ConferenceCalendarResponse } from "@/lib/api";
import { makeT } from "@/lib/discovery";
import { formatDateDual, tehranToday } from "@/lib/format";
import { CALENDAR_KIND_LABELS, confLabel, confTitle } from "@/lib/conferences";

export const metadata: Metadata = {
  title: "تقویم همایش‌ها | Conferences calendar",
};

const WEEKDAYS_FA = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function tehranDayKey(iso: string): string {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
}

function kindTone(kind: string): string {
  if (kind.includes("deadline")) return "deadline";
  if (kind.includes("registration")) return "registration";
  if (kind === "start_date" || kind === "end_date") return "event";
  return "result";
}

export default async function ConferencesCalendarPage({
  params,
  searchParams,
}: PageProps<"/[lang]/conferences/calendar">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = makeT(en);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const str = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";

  const now = new Date();
  const todayKey = tehranToday();
  const param = /^\d{4}-(0[1-9]|1[0-2])$/.test(str("m")) ? str("m") : "";
  const view = param
    ? new Date(`${param}-01T00:00:00Z`)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const year = view.getUTCFullYear();
  const month = view.getUTCMonth();
  const currentMonth = monthKey(view);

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
  const offset = en
    ? new Date(Date.UTC(year, month, 1)).getUTCDay()
    : (new Date(Date.UTC(year, month, 1)).getUTCDay() + 1) % 7;
  const prev = new Date(Date.UTC(year, month - 1, 1));
  const next = new Date(Date.UTC(year, month + 1, 1));
  const weekdays = en ? WEEKDAYS_EN : WEEKDAYS_FA;

  const result = await serverFetch<ConferenceCalendarResponse>(
    `/conferences/calendar/${buildQuery({ month: currentMonth })}`,
    { revalidate: 0 },
  );
  const events = result.ok ? result.data.results : [];
  const eventsByDay = new Map<string, typeof events>();
  for (const event of events) {
    const key = tehranDayKey(event.date);
    eventsByDay.set(key, [...(eventsByDay.get(key) ?? []), event]);
  }

  // Show all events of the month grouped by day below the grid.
  const sortedDays = [...eventsByDay.keys()].sort();

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("همایش‌های علمی|Scientific conferences"), href: `/${lang}/conferences` },
        { label: t("تقویم|Calendar") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("همایش‌های علمی|Scientific conferences")}
        title={t("تقویم همایش‌ها|Conferences calendar")}
        desc={t(
          "مهلت‌های مقاله و چکیده، ثبت‌نام و تاریخ برگزاری همایش‌های منتشرشده در یک نمای ماهانه. تاریخ‌ها به وقت تهران نمایش داده می‌شوند.|Paper and abstract deadlines, registration and conference dates for published conferences in one monthly view. Dates are shown in Tehran time.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/conferences`}>
              <List size={16} aria-hidden="true" />
              {t("فهرست همایش‌ها", "Conference list")}
            </Link>
            <Link className="outline" href={`/${lang}/conferences?collection=open_paper`}>
              {t("پذیرش مقاله باز", "Accepting papers")}
            </Link>
          </>
        }
      />

      <section className="calendar-card conf-calendar">
        <div className="line">
          <h2>
            <CalendarDays size={20} aria-hidden="true" />
            {monthLabel} <small className="muted">({altLabel})</small>
          </h2>
          <div className="actions conf-cal-nav">
            <Link className="outline sm" href={`?m=${monthKey(prev)}`} aria-label={t("ماه قبل", "Previous month")}>
              {t("ماه قبل", "Previous")}
            </Link>
            <Link className="outline sm" href={`/${lang}/conferences/calendar`}>
              {t("ماه جاری", "Today")}
            </Link>
            <Link className="outline sm" href={`?m=${monthKey(next)}`} aria-label={t("ماه بعد", "Next month")}>
              {t("ماه بعد", "Next")} <Arrow size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="cal-grid conf-cal-grid" role="grid" aria-label={monthLabel}>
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
            const iso = `${currentMonth}-${String(day).padStart(2, "0")}`;
            const dayEvents = eventsByDay.get(iso) ?? [];
            return (
              <div
                key={iso}
                role="gridcell"
                className={`cal-day conf-cal-day${iso === todayKey ? " today" : ""}${dayEvents.length > 0 ? " is-has-events" : ""}`}
              >
                <b>{day.toLocaleString(en ? "en" : "fa-IR")}</b>
                {dayEvents.slice(0, 3).map((event) => (
                  <Link
                    key={`${event.conference_id}-${event.kind}`}
                    href={`/${lang}/conferences/${event.conference_id}`}
                    className={`conf-cal-chip conf-cal-chip--${kindTone(event.kind)}`}
                    title={`${confTitle({ title_fa: event.title_fa, title_en: event.title_en }, lang)} — ${confLabel(CALENDAR_KIND_LABELS, event.kind, en)}`}
                  >
                    {event.acronym || confTitle({ title_fa: event.title_fa, title_en: event.title_en }, lang)}
                  </Link>
                ))}
                {dayEvents.length > 3 && (
                  <span className="conf-cal-more">+{dayEvents.length - 3}</span>
                )}
              </div>
            );
          })}
        </div>

        {!result.ok ? (
          <StateNotice tone="error" title={t("دریافت تقویم ممکن نشد|Could not load the calendar")}>
            <p>
              {result.status === 0
                ? t("ارتباط با سامانه برقرار نشد.|The service did not respond.")
                : t("سامانه خطا برگرداند. دوباره تلاش کنید.|The service returned an error. Please retry.")}
            </p>
            <div className="actions">
              <Link className="outline" href={`?m=${currentMonth}`}>
                {t("تلاش دوباره", "Retry")}
              </Link>
            </div>
          </StateNotice>
        ) : events.length === 0 ? (
          <p className="muted" role="status">
            {t(
              "در این ماه مهلت یا رویداد همایشی ثبت نشده است. ماه دیگری را بررسی کنید یا همه همایش‌های آینده را ببینید.|No conference deadlines or events fall in this month. Check another month or view all upcoming conferences.",
            )}
          </p>
        ) : (
          <div className="conf-cal-legend" aria-label={t("راهنمای رنگ‌ها", "Color legend")}>
            <span className="conf-cal-chip conf-cal-chip--deadline">{t("مهلت", "Deadline")}</span>
            <span className="conf-cal-chip conf-cal-chip--registration">{t("ثبت‌نام", "Registration")}</span>
            <span className="conf-cal-chip conf-cal-chip--event">{t("برگزاری", "Event")}</span>
            <span className="conf-cal-chip conf-cal-chip--result">{t("نتیجه/نسخه نهایی", "Result / final")}</span>
          </div>
        )}
      </section>

      {result.ok && sortedDays.length > 0 && (
        <section className="panel" aria-labelledby="conf-cal-list-heading">
          <h2 className="panel-title" id="conf-cal-list-heading">
            {t("رویدادهای این ماه", "Events this month")}{" "}
            <small className="muted">({events.length.toLocaleString(en ? "en" : "fa-IR")})</small>
          </h2>
          <ul className="conf-cal-list">
            {sortedDays.map((day) => (
              <li key={day}>
                <h3 className="conf-cal-date">
                  {formatDateDual(`${day}T00:00:00Z`, lang)}
                  {en ? "" : ""}
                </h3>
                <ul className="ws-list">
                  {(eventsByDay.get(day) ?? []).map((event) => {
                    const title = confTitle({ title_fa: event.title_fa, title_en: event.title_en }, lang);
                    return (
                      <li className="ws-row" key={`${event.conference_id}-${event.kind}`}>
                        <div className="ws-row__main">
                          <p className="ws-row__title">
                            <Link href={`/${lang}/conferences/${event.conference_id}`}>
                              <bdi>{event.acronym ? `${event.acronym} — ${title}` : title}</bdi>
                            </Link>
                          </p>
                          <ul className="ws-row__meta">
                            <li>
                              <span className={`conf-cal-chip conf-cal-chip--${kindTone(event.kind)}`}>
                                {confLabel(CALENDAR_KIND_LABELS, event.kind, en)}
                              </span>
                            </li>
                            <li>
                              <bdi>{formatDateDual(event.date, lang)}</bdi>
                            </li>
                          </ul>
                        </div>
                        <div className="ws-row__actions">
                          <Link className="outline sm" href={`/${lang}/conferences/${event.conference_id}`}>
                            {t("جزئیات", "Details")}
                          </Link>
                          <a
                            className="outline sm"
                            href={`/api/v1/conferences/${event.conference_id}/ics/`}
                            download
                          >
                            <Download size={14} aria-hidden="true" />
                            ICS
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageShell>
  );
}
