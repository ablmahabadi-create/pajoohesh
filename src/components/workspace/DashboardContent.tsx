"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlarmClock,
  BellRing,
  Bookmark,
  CalendarDays,
  CalendarPlus,
  Download,
  ListChecks,
  NotebookPen,
  Telescope,
} from "lucide-react";
import { api, localizeTitle } from "@/lib/api";
import type {
  CalendarEvent,
  Notification,
  PlannerTask,
  Reminder,
  SavedOpportunity,
} from "@/lib/workspace-types";
import type { OpportunityDetail } from "@/lib/api";
import {
  downloadCalendarExport,
  errorText,
  fetchOpportunityDetails,
  tehranDayKey,
  useWorkspaceData,
  WS_PAGE_MAX,
} from "@/lib/workspace-client";
import { formatDateDual, tehranToday } from "@/lib/format";
import { deadlineInfo, makeT } from "@/lib/discovery";
import { WsEmpty, WsState } from "./ui";
import {
  EVENT_KIND_LABELS,
  PERSONAL_STATUS_LABELS,
  choiceLabel,
} from "./labels";

/**
 * R07-T01 — researcher dashboard. Every number and list below comes from the
 * real /me/* APIs on mount: saved opportunities (enriched with opportunity
 * deadlines), planner tasks, reminders, calendar events and notifications.
 * Nothing is mocked; sections the backend cannot provide yet say so honestly.
 */

type DatedItem = {
  key: string;
  date: string;
  title: string;
  href: string | null;
  kind: "opportunity-deadline" | "personal-deadline" | "task" | "event" | "reminder";
};

type DashboardData = {
  saved: SavedOpportunity[];
  savedCount: number;
  details: Map<string, OpportunityDetail>;
  detailsFailed: boolean;
  tasks: PlannerTask[];
  reminders: Reminder[];
  events: CalendarEvent[];
  notifications: Notification[];
  notificationsUnread: number;
  failed: string[];
};

async function loadDashboard(signal: AbortSignal): Promise<DashboardData> {
  const [savedRes, tasksRes, remindersRes, eventsRes, notificationsRes] =
    await Promise.allSettled([
      api.me.savedOpportunities.list({ page_size: WS_PAGE_MAX }),
      api.me.tasks.list({ page_size: WS_PAGE_MAX }),
      api.me.reminders.list({ page_size: WS_PAGE_MAX }),
      api.me.calendar.list({ page_size: WS_PAGE_MAX }),
      api.me.notifications.list({ page_size: WS_PAGE_MAX }),
    ]);

  const settled = [
    { name: "saved", result: savedRes },
    { name: "tasks", result: tasksRes },
    { name: "reminders", result: remindersRes },
    { name: "events", result: eventsRes },
    { name: "notifications", result: notificationsRes },
  ] as const;

  const failed: string[] = settled
    .filter(({ result }) => result.status === "rejected")
    .map(({ name }) => name);
  const unreachable = settled.every(({ result }) => result.status === "rejected") &&
    settled.some(({ result }) => {
      if (result.status !== "rejected") return false;
      const status = (result.reason as { status?: number } | undefined)?.status;
      return status === 0 || status === undefined;
    });

  // Every section down with a network failure → honest "service unreachable".
  if (unreachable) {
    const error = new Error("unreachable") as Error & { status: number };
    error.status = 0;
    throw error;
  }

  const saved = savedRes.status === "fulfilled" ? savedRes.value.results : [];
  const tasks = tasksRes.status === "fulfilled" ? tasksRes.value.results : [];
  const reminders = remindersRes.status === "fulfilled" ? remindersRes.value.results : [];
  const events = eventsRes.status === "fulfilled" ? eventsRes.value.results : [];
  const notifications =
    notificationsRes.status === "fulfilled" ? notificationsRes.value.results : [];

  // Enrich the most recent saved opportunities with real opportunity data so
  // platform deadlines (not only personal ones) can drive the dashboard.
  let details = new Map<string, OpportunityDetail>();
  let detailsFailed = false;
  if (saved.length > 0) {
    try {
      details = await fetchOpportunityDetails(
        saved.slice(0, 5).map((item) => item.opportunity),
        signal,
      );
    } catch (error) {
      if ((error as { name?: string }).name === "AbortError") throw error;
      detailsFailed = true;
    }
  }

  return {
    saved,
    savedCount: savedRes.status === "fulfilled" ? savedRes.value.count : 0,
    details,
    detailsFailed,
    tasks,
    reminders,
    events,
    notifications,
    notificationsUnread: notifications.filter((item) => !item.read_at).length,
    failed: [...failed],
  };
}

export function DashboardContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadDashboard, []);
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState("");

  async function exportCalendar() {
    setExporting(true);
    setExportNote("");
    try {
      await downloadCalendarExport();
      setExportNote(t("فایل تقویم دریافت شد.|Calendar file downloaded."));
    } catch (error) {
      setExportNote(errorText(error, en));
    } finally {
      setExporting(false);
    }
  }

  return (
    <WsState
      en={en}
      state={state}
      onRetry={refresh}
      empty={(data) => <DashboardView lang={lang} data={data} exportBlock={
        <>
          <button type="button" className="outline sm" onClick={exportCalendar} disabled={exporting}>
            <Download size={15} aria-hidden="true" />
            {exporting ? t("در حال دریافت…", "Exporting…") : t("خروجی تقویم (ICS)", "Export calendar (ICS)")}
          </button>
          {exportNote && <span className="muted">{exportNote}</span>}
        </>
      } />}
    />
  );
}

function DashboardView({
  lang,
  data,
  exportBlock,
}: {
  lang: string;
  data: DashboardData;
  exportBlock: React.ReactNode;
}) {
  const en = lang === "en";
  const t = makeT(en);
  const fmt = (value: number) => value.toLocaleString(en ? "en" : "fa-IR");
  const today = tehranToday();
  const todayKey = today;

  const activeTasks = data.tasks.filter(
    (task) => task.status === "pending" || task.status === "in_progress",
  );
  const todaysTasks = activeTasks.filter((task) => {
    if (!task.due_date) return false;
    const dueKey = tehranDayKey(task.due_date);
    return dueKey <= todayKey;
  });
  const inProgress = data.tasks.filter((task) => task.status === "in_progress");

  const upcomingReminders = data.reminders
    .filter((reminder) => reminder.is_active && !reminder.is_cancelled)
    .filter((reminder) => tehranDayKey(reminder.remind_at) >= todayKey);

  const upcomingEvents = data.events
    .filter((event) => tehranDayKey(event.start) >= todayKey)
    .slice(0, 6);

  // Merged "nearest deadlines" list — opportunity deadlines, personal
  // deadlines, task due dates, calendar events and reminders, sorted.
  const dated: DatedItem[] = [];
  for (const saved of data.saved) {
    const detail = data.details.get(saved.opportunity);
    if (detail?.next_deadline) {
      dated.push({
        key: `opp-${saved.id}`,
        date: detail.next_deadline,
        title: localizeTitle(detail, lang),
        href: `/${lang}/opportunities/${detail.id}/${detail.slug || "detail"}`,
        kind: "opportunity-deadline",
      });
    }
    if (saved.internal_deadline) {
      dated.push({
        key: `pers-${saved.id}`,
        date: saved.internal_deadline,
        title:
          detail && detail.next_deadline
            ? localizeTitle(detail, lang)
            : saved.opportunity_title || t("مهلت شخصی", "Personal deadline"),
        href: `/${lang}/opportunities/${saved.opportunity}`,
        kind: "personal-deadline",
      });
    }
  }
  for (const task of activeTasks) {
    if (!task.due_date) continue;
    dated.push({
      key: `task-${task.id}`,
      date: task.due_date,
      title: task.title,
      href: `/${lang}/workspace/planner`,
      kind: "task",
    });
  }
  for (const event of data.events) {
    if (tehranDayKey(event.start) < todayKey) continue;
    dated.push({
      key: `event-${event.id}`,
      date: event.start,
      title: event.title,
      href: `/${lang}/workspace/calendar`,
      kind: "event",
    });
  }
  for (const reminder of upcomingReminders) {
    dated.push({
      key: `rem-${reminder.id}`,
      date: reminder.remind_at,
      title: reminder.notes || t("یادآور", "Reminder"),
      href: `/${lang}/workspace/planner`,
      kind: "reminder",
    });
  }
  dated.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const nearest = dated.slice(0, 7);

  const recentSaved = data.saved.slice(0, 4);
  const recentNotifications = data.notifications.slice(0, 5);

  const kindLabel = (kind: DatedItem["kind"]): string => {
    switch (kind) {
      case "opportunity-deadline":
        return t("مهلت فرصت", "Opportunity deadline");
      case "personal-deadline":
        return t("مهلت شخصی", "Personal deadline");
      case "task":
        return t("وظیفه", "Task");
      case "event":
        return t("تقویم", "Calendar");
      case "reminder":
        return t("یادآور", "Reminder");
    }
  };

  return (
    <div className="ws-content">
      <div className="ws-stats">
        <div className="ws-stat">
          <span className="ws-stat__value">{fmt(data.savedCount)}</span>
          <span className="ws-stat__label">{t("فرصت ذخیره‌شده", "Saved opportunities")}</span>
        </div>
        <div className="ws-stat">
          <span className="ws-stat__value">{fmt(activeTasks.length)}</span>
          <span className="ws-stat__label">{t("وظیفه فعال", "Active tasks")}</span>
        </div>
        <div className="ws-stat">
          <span className="ws-stat__value">{fmt(upcomingReminders.length)}</span>
          <span className="ws-stat__label">{t("یادآور پیش‌رو", "Upcoming reminders")}</span>
        </div>
        <div className="ws-stat">
          <span className="ws-stat__value">{fmt(data.notificationsUnread)}</span>
          <span className="ws-stat__label">{t("اعلان خوانده‌نشده", "Unread notifications")}</span>
        </div>
      </div>

      <div className="ws-quick" aria-label={t("اقدامات سریع", "Quick actions")}>
        <Link className="primary sm" href={`/${lang}/opportunities`}>
          <Telescope size={15} aria-hidden="true" />
          {t("مرور فرصت‌ها", "Browse opportunities")}
        </Link>
        <Link className="outline sm" href={`/${lang}/workspace/planner`}>
          <ListChecks size={15} aria-hidden="true" />
          {t("وظیفه جدید", "New task")}
        </Link>
        <Link className="outline sm" href={`/${lang}/workspace/notes`}>
          <NotebookPen size={15} aria-hidden="true" />
          {t("یادداشت جدید", "New note")}
        </Link>
        <Link className="outline sm" href={`/${lang}/workspace/calendar`}>
          <CalendarPlus size={15} aria-hidden="true" />
          {t("رویداد تقویم", "Calendar event")}
        </Link>
        {exportBlock}
      </div>

      {data.failed.length > 0 && (
        <p className="muted" role="status">
          {t(
            "بخش‌هایی از داده‌ها اکنون بارگذاری نشدند؛ بازنگری صفحه داده‌ها را تازه می‌کند.",
            "Some sections could not be loaded just now; reloading the dashboard refreshes them.",
          )}
        </p>
      )}

      <div className="ws-columns">
        <section className="ws-panel" aria-labelledby="ws-deadlines-title">
          <h2 className="ws-section-title" id="ws-deadlines-title">
            <span>
              <AlarmClock size={16} aria-hidden="true" /> {t("نزدیک‌ترین مهلت‌ها", "Nearest deadlines")}
            </span>
          </h2>
          {nearest.length === 0 ? (
            <WsEmpty
              en={en}
              title={t("مهلت ثبت‌شده‌ای نیست", "No deadlines recorded")}
              description={t(
                "با ذخیره فرصت‌ها و ثبت وظایف، مهلت‌ها این‌جا مرتب نمایش داده می‌شوند.",
                "Save opportunities and add tasks to see deadlines here, sorted.",
              )}
              action={
                <Link className="outline sm" href={`/${lang}/opportunities`}>
                  {t("مرور فرصت‌ها", "Browse opportunities")}
                </Link>
              }
            />
          ) : (
            <ul className="ws-list">
              {nearest.map((item) => {
                const info = deadlineInfo(item.date, today, lang);
                return (
                  <li className="ws-row" key={item.key}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">
                        {item.href ? <a href={item.href}><bdi>{item.title}</bdi></a> : <bdi>{item.title}</bdi>}
                      </p>
                      <ul className="ws-row__meta">
                        <li>{kindLabel(item.kind)}</li>
                        <li>{formatDateDual(item.date, lang)}</li>
                      </ul>
                    </div>
                    {info.label && (
                      <span className={`deadline-tag is-${info.tone}`}>{info.label}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="ws-panel" aria-labelledby="ws-today-title">
          <h2 className="ws-section-title" id="ws-today-title">
            <span>
              <ListChecks size={16} aria-hidden="true" /> {t("وظایف امروز", "Today's tasks")}
            </span>
            <Link href={`/${lang}/workspace/planner`}>{t("برنامه‌ریز", "Planner")}</Link>
          </h2>
          {todaysTasks.length === 0 ? (
            <WsEmpty
              en={en}
              title={t("برای امروز وظیفه‌ای نیست", "Nothing due today")}
              description={t(
                "وظایف با سررسید امروز یا گذشته در این بخش می‌آیند.",
                "Tasks due today — or overdue — appear in this list.",
              )}
            />
          ) : (
            <ul className="ws-list">
              {todaysTasks.slice(0, 6).map((task) => {
                const overdue = task.due_date !== null && tehranDayKey(task.due_date) < todayKey;
                return (
                  <li className="ws-row" key={task.id}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">{task.title}</p>
                      <ul className="ws-row__meta">
                        {task.due_date && (
                          <li className={overdue ? "ws-expired" : undefined}>
                            {overdue ? t("گذشته", "Overdue") : t("امروز", "Today")} ·{" "}
                            {formatDateDual(task.due_date, lang)}
                          </li>
                        )}
                      </ul>
                    </div>
                    {task.status === "in_progress" && (
                      <span className="badge badge--info">{t("در جریان", "In progress")}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="ws-panel" aria-labelledby="ws-saved-title">
          <h2 className="ws-section-title" id="ws-saved-title">
            <span>
              <Bookmark size={16} aria-hidden="true" /> {t("فرصت‌های ذخیره‌شده", "Saved opportunities")}
            </span>
            <Link href={`/${lang}/workspace/saved`}>{t("همه", "View all")}</Link>
          </h2>
          {recentSaved.length === 0 ? (
            <WsEmpty
              en={en}
              title={t("هنوز فرصتی ذخیره نکرده‌اید", "No saved opportunities yet")}
              action={
                <Link className="outline sm" href={`/${lang}/opportunities`}>
                  {t("مرور فرصت‌ها", "Browse opportunities")}
                </Link>
              }
            />
          ) : (
            <ul className="ws-list">
              {recentSaved.map((saved) => {
                const detail = data.details.get(saved.opportunity);
                return (
                  <li className="ws-row" key={saved.id}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">
                        <a href={`/${lang}/opportunities/${saved.opportunity}`}>
                          <bdi>{detail ? localizeTitle(detail, lang) : saved.opportunity_title}</bdi>
                        </a>
                      </p>
                      <ul className="ws-row__meta">
                        {detail?.next_deadline && (
                          <li>
                            {t("مهلت", "Deadline")}: {formatDateDual(detail.next_deadline, lang)}
                          </li>
                        )}
                      </ul>
                    </div>
                    <span className="badge badge--neutral">
                      {choiceLabel(PERSONAL_STATUS_LABELS, saved.personal_status, en)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="ws-panel" aria-labelledby="ws-programs-title">
          <h2 className="ws-section-title" id="ws-programs-title">
            <span>
              <ListChecks size={16} aria-hidden="true" /> {t("برنامه‌های در جریان", "Work in progress")}
            </span>
            <Link href={`/${lang}/workspace/planner`}>{t("برنامه‌ریز", "Planner")}</Link>
          </h2>
          {inProgress.length === 0 ? (
            <WsEmpty
              en={en}
              title={t("کار در جریانی نیست", "Nothing in progress")}
              description={t(
                "وظایف را در برنامه‌ریز به حالت «در جریان» ببرید تا این‌جا دیده شوند.",
                "Set planner tasks to “in progress” to track them here.",
              )}
            />
          ) : (
            <ul className="ws-list">
              {inProgress.slice(0, 5).map((task) => (
                <li className="ws-row" key={task.id}>
                  <div className="ws-row__main">
                    <p className="ws-row__title">{task.title}</p>
                    {task.due_date && (
                      <ul className="ws-row__meta">
                        <li>{t("سررسید", "Due")}: {formatDateDual(task.due_date, lang)}</li>
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ws-panel" aria-labelledby="ws-calendar-title">
          <h2 className="ws-section-title" id="ws-calendar-title">
            <span>
              <CalendarDays size={16} aria-hidden="true" /> {t("تقویم فشرده", "Compact calendar")}
            </span>
            <Link href={`/${lang}/workspace/calendar`}>{t("تقویم کامل", "Full calendar")}</Link>
          </h2>
          {upcomingEvents.length === 0 ? (
            <WsEmpty
              en={en}
              title={t("رویداد پیش‌رویی نیست", "No upcoming events")}
              description={t(
                "مهلت‌های رسمی و یادآورهای شخصی در تقویم می‌کار شما جمع می‌شوند.",
                "Official deadlines and personal reminders gather in your workspace calendar.",
              )}
            />
          ) : (
            <ul className="ws-list">
              {upcomingEvents.slice(0, 5).map((event) => (
                <li className="ws-row" key={event.id}>
                  <div className="ws-row__main">
                    <p className="ws-row__title">{event.title}</p>
                    <ul className="ws-row__meta">
                      <li>{formatDateDual(event.start, lang)}</li>
                    </ul>
                  </div>
                  <span className={`ws-cal-chip ws-cal-chip--${event.event_kind === "official_deadline" ? "deadline" : event.event_kind === "research_task" ? "task" : "reminder"}`}>
                    {choiceLabel(EVENT_KIND_LABELS, event.event_kind, en)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ws-panel" aria-labelledby="ws-notifications-title">
          <h2 className="ws-section-title" id="ws-notifications-title">
            <span>
              <BellRing size={16} aria-hidden="true" /> {t("اعلان‌های اخیر", "Recent notifications")}
            </span>
            <Link href={`/${lang}/workspace/notifications`}>{t("همه", "View all")}</Link>
          </h2>
          {recentNotifications.length === 0 ? (
            <WsEmpty
              en={en}
              title={t("اعلانی دریافت نشده", "No notifications yet")}
              description={t(
                "با فعال‌کردن هشدارها، تغییر فرصت‌ها و مهلت‌ها این‌جا خبر می‌دهند.",
                "Alert rules will report opportunity changes and deadlines here.",
              )}
            />
          ) : (
            <ul className="ws-list">
              {recentNotifications.map((notification) => (
                <li
                  className={`ws-row${notification.read_at ? "" : " ws-row--unread"}`}
                  key={notification.id}
                >
                  <div className="ws-row__main">
                    <p className="ws-row__title">{notification.title}</p>
                    <ul className="ws-row__meta">
                      <li>{formatDateDual(notification.occurred_at, lang)}</li>
                      <li>{notification.event_type}</li>
                    </ul>
                  </div>
                  {!notification.read_at && (
                    <span className="ws-unread" aria-label={t("خوانده‌نشده", "unread")} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="muted" role="note">
        {t(
          "بخش همایش‌ها پس از پیاده‌سازی ماژول همایش‌ها (R08) به میزکار اضافه می‌شود.",
          "The conferences section joins the dashboard once the conferences module ships (R08).",
        )}
      </p>
    </div>
  );
}
