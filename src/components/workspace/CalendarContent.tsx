"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus } from "lucide-react";
import {
  jalaaliMonthLength,
  toGregorian,
  toJalaali,
} from "jalaali-js";
import { api } from "@/lib/api";
import type { CalendarEvent, EventKind } from "@/lib/workspace-types";
import { EVENT_KINDS } from "@/lib/workspace-types";
import {
  downloadCalendarExport,
  errorText,
  tehranDayKey,
  useWorkspaceData,
  WS_PAGE_MAX,
} from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import { EVENT_KIND_LABELS, choiceLabel } from "./labels";
import { FormDialog, FormFeedback, WsState } from "./ui";

/**
 * R07 — workspace calendar on real /me/calendar/ events with a monthly grid
 * (Jalali months for fa, Gregorian for en), event kind chips, day detail,
 * personal event creation and the authenticated ICS export
 * (GET /me/calendar/export/).
 */

type CalendarData = { events: CalendarEvent[] };

type CalCursor =
  | { mode: "fa"; jy: number; jm: number }
  | { mode: "en"; gy: number; gm: number };

function tehranTodayParts(): { gy: number; gm: number; gd: number } {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
  return {
    gy: Number(today.slice(0, 4)),
    gm: Number(today.slice(5, 7)),
    gd: Number(today.slice(8, 10)),
  };
}

async function loadCalendar(signal: AbortSignal): Promise<CalendarData> {
  const list = await api.me.calendar.list({ page_size: WS_PAGE_MAX });
  return { events: list.results };
}

type CalendarDay = {
  key: string;
  label: number;
  out: boolean;
};

export function CalendarContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadCalendar, []);
  const [cursor, setCursor] = useState<CalCursor>(() => {
    const { gy, gm, gd } = tehranTodayParts();
    if (en) return { mode: "en", gy, gm };
    const jalali = toJalaali(gy, gm, gd);
    return { mode: "fa", jy: jalali.jy, jm: jalali.jm };
  });
  const [selectedDay, setSelectedDay] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    event_kind: "personal_reminder" as EventKind,
    start: "",
    end: "",
    all_day: false,
    description: "",
  });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [exporting, setExporting] = useState(false);

  const data = state.phase === "ready" ? state.data : null;

  const monthTitle = useMemo(() => {
    if (cursor.mode === "en") {
      return new Intl.DateTimeFormat("en", {
        month: "long",
        year: "numeric",
        timeZone: "Asia/Tehran",
      }).format(new Date(Date.UTC(cursor.gy, cursor.gm - 1, 1)));
    }
    const monthNames = [
      "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
      "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
    ];
    return `${monthNames[cursor.jm - 1]} ${cursor.jy.toLocaleString("fa-IR")}`;
  }, [cursor]);

  const days = useMemo<CalendarDay[]>(() => {
    if (cursor.mode === "en") {
      const first = new Date(Date.UTC(cursor.gy, cursor.gm - 1, 1));
      const offset = (first.getUTCDay() + 6) % 7; // Monday-first
      const length = new Date(Date.UTC(cursor.gy, cursor.gm, 0)).getUTCDate();
      const cells: CalendarDay[] = [];
      for (let index = 0; index < offset; index += 1) {
        cells.push({ key: "", label: 0, out: true });
      }
      for (let day = 1; day <= length; day += 1) {
        const key = `${cursor.gy}-${String(cursor.gm).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        cells.push({ key, label: day, out: false });
      }
      return cells;
    }
    const first = toGregorian(cursor.jy, cursor.jm, 1);
    const firstDate = new Date(Date.UTC(first.gy, first.gm - 1, first.gd));
    const offset = (firstDate.getUTCDay() + 1) % 7; // Saturday-first
    const length = jalaaliMonthLength(cursor.jy, cursor.jm);
    const cells: CalendarDay[] = [];
    for (let index = 0; index < offset; index += 1) {
      cells.push({ key: "", label: 0, out: true });
    }
    for (let day = 1; day <= length; day += 1) {
      const converted = toGregorian(cursor.jy, cursor.jm, day);
      cells.push({
        key: `${converted.gy}-${String(converted.gm).padStart(2, "0")}-${String(converted.gd).padStart(2, "0")}`,
        label: day,
        out: false,
      });
    }
    return cells;
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    (data?.events ?? []).forEach((event) => {
      const key = tehranDayKey(event.start);
      map.set(key, [...(map.get(key) ?? []), event]);
    });
    return map;
  }, [data]);

  const dowLabels = en
    ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
    : ["ش", "ی", "د", "س", "چ", "پ", "ج"];

  const todayKey = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });

  function shiftMonth(direction: 1 | -1) {
    if (cursor.mode === "en") {
      let gm = cursor.gm + direction;
      let gy = cursor.gy;
      if (gm < 1) { gm = 12; gy -= 1; }
      if (gm > 12) { gm = 1; gy += 1; }
      setCursor({ mode: "en", gy, gm });
      return;
    }
    let jm = cursor.jm + direction;
    let jy = cursor.jy;
    if (jm < 1) { jm = 12; jy -= 1; }
    if (jm > 12) { jm = 1; jy += 1; }
    setCursor({ mode: "fa", jy, jm });
  }

  async function submitEvent() {
    setBusy(true);
    setFormError("");
    try {
      await api.me.calendar.create({
        title: form.title.trim(),
        event_kind: form.event_kind,
        start: new Date(form.start).toISOString(),
        end: form.end ? new Date(form.end).toISOString() : null,
        all_day: form.all_day,
        description: form.description,
      });
      setFeedback(t("رویداد ثبت شد.|Event created."));
      setEditorOpen(false);
      refresh();
    } catch (error) {
      setFormError(errorText(error, en));
    } finally {
      setBusy(false);
    }
  }

  async function exportIcs() {
    setExporting(true);
    setFormError("");
    try {
      await downloadCalendarExport();
      setFeedback(t("فایل ICS دریافت شد.|ICS file downloaded."));
    } catch (error) {
      setFormError(errorText(error, en));
    } finally {
      setExporting(false);
    }
  }

  const selectedEvents = selectedDay ? eventsByDay.get(selectedDay) ?? [] : [];

  return (
    <div className="ws-content">
      <div className="ws-cal-head">
        <div className="ws-cal-nav">
          <button
            type="button"
            className="icon-action"
            onClick={() => shiftMonth(-1)}
            aria-label={t("ماه قبل", "Previous month")}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <h2 className="ws-cal-title">{monthTitle}</h2>
          <button
            type="button"
            className="icon-action"
            onClick={() => shiftMonth(1)}
            aria-label={t("ماه بعد", "Next month")}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="ws-quick">
          <button
            type="button"
            className="primary sm"
            onClick={() => {
              setForm({
                title: "",
                event_kind: "personal_reminder",
                start: selectedDay ? `${selectedDay}T09:00` : "",
                end: "",
                all_day: false,
                description: "",
              });
              setFormError("");
              setEditorOpen(true);
            }}
          >
            <Plus size={15} aria-hidden="true" />
            {t("رویداد شخصی", "Personal event")}
          </button>
          <button type="button" className="outline sm" onClick={exportIcs} disabled={exporting}>
            <Download size={15} aria-hidden="true" />
            {exporting ? "…" : t("خروجی ICS", "ICS export")}
          </button>
        </div>
      </div>

      <FormFeedback error={formError} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) => (
          <>
            <div className="ws-panel">
              <div className="ws-cal-grid" role="grid" aria-label={monthTitle}>
                {dowLabels.map((label) => (
                  <div className="ws-cal-dow" key={label} role="columnheader">
                    {label}
                  </div>
                ))}
                {days.map((day, index) => {
                  if (day.out) {
                    return <div className="ws-cal-empty" key={`out-${index}`} aria-hidden="true" />;
                  }
                  const dayEvents = eventsByDay.get(day.key) ?? [];
                  const isToday = day.key === todayKey;
                  return (
                    <button
                      type="button"
                      key={day.key}
                      className={`ws-cal-cell${day.key === selectedDay ? " is-selected" : ""}${isToday ? " is-today" : ""}${dayEvents.length > 0 ? " is-has-events" : ""}`}
                      onClick={() => setSelectedDay(day.key)}
                      aria-label={day.key}
                    >
                      <span className="ws-cal-daynum">
                        {en ? day.label : day.label.toLocaleString("fa-IR")}
                      </span>
                      <span className="ws-cal-events">
                        {dayEvents.slice(0, 2).map((event) => (
                          <span
                            key={event.id}
                            className={`ws-cal-chip ws-cal-chip--${event.event_kind.includes("deadline") ? "deadline" : event.event_kind === "research_task" ? "task" : event.event_kind === "conference_event" ? "task" : "reminder"}`}
                          >
                            {event.title}
                          </span>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="ws-cal-chip">
                            +{dayEvents.length - 2}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedDay && (
              <div className="ws-panel">
                <h3 className="ws-section-title">
                  {t("رویدادهای روز", "Events of the day")}{" "}
                  {en
                    ? selectedDay
                    : formatDateDual(`${selectedDay}T00:00:00`, lang)}
                </h3>
                {selectedEvents.length === 0 ? (
                  <p className="muted" role="status">
                    {t("رویدادی برای این روز ثبت نشده است.|No events recorded for this day.")}
                  </p>
                ) : (
                  <ul className="ws-list">
                    {selectedEvents.map((event) => (
                      <li className="ws-row" key={event.id}>
                        <div className="ws-row__main">
                          <p className="ws-row__title">{event.title}</p>
                          <ul className="ws-row__meta">
                            <li>{choiceLabel(EVENT_KIND_LABELS, event.event_kind, en)}</li>
                            <li>
                              {event.all_day
                                ? t("تمام‌روز", "All day")
                                : formatDateDual(event.start, lang)}
                            </li>
                            {event.opportunity && (
                              <li>
                                <a href={`/${lang}/opportunities/${event.opportunity}`}>
                                  {t("فرصت مرتبط", "Linked opportunity")}
                                </a>
                              </li>
                            )}
                            {event.conference && (
                              <li>
                                <a href={`/${lang}/conferences/${event.conference}`}>
                                  {t("همایش مرتبط", "Linked conference")}
                                </a>
                              </li>
                            )}
                          </ul>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {data.events.length === 0 && (
              <p className="muted" role="status">
                {t(
                  "هنوز رویدادی در تقویم میکار نیست؛ مهلت‌های فرصت‌های ذخیره‌شده را با رویداد شخصی ثبت کنید.",
                  "Your calendar is empty; record deadlines of saved opportunities as personal events.",
                )}
              </p>
            )}
          </>
        )}
      />

      <FormDialog
        open={editorOpen}
        title={t("رویداد شخصی جدید", "New personal event")}
        onClose={() => {
          setEditorOpen(false);
          setFormError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitEvent();
          }}
        >
          <label>
            <span>{t("عنوان", "Title")}</span>
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
              maxLength={300}
            />
          </label>
          <label>
            <span>{t("نوع رویداد", "Event kind")}</span>
            <select
              value={form.event_kind}
              onChange={(event) =>
                setForm({ ...form, event_kind: event.target.value as EventKind })
              }
            >
              {EVENT_KINDS.map((value) => (
                <option key={value} value={value}>
                  {choiceLabel(EVENT_KIND_LABELS, value, en)}
                </option>
              ))}
            </select>
          </label>
          <div className="ws-form-grid">
            <label>
              <span>{t("شروع", "Start")}</span>
              <input
                type="datetime-local"
                value={form.start}
                onChange={(event) => setForm({ ...form, start: event.target.value })}
                required
              />
            </label>
            <label>
              <span>{t("پایان (اختیاری)", "End (optional)")}</span>
              <input
                type="datetime-local"
                value={form.end}
                onChange={(event) => setForm({ ...form, end: event.target.value })}
              />
            </label>
          </div>
          <label className="ws-form-check">
            <input
              type="checkbox"
              checked={form.all_day}
              onChange={(event) => setForm({ ...form, all_day: event.target.checked })}
            />
            <span>{t("تمام‌روز", "All day")}</span>
          </label>
          <label>
            <span>{t("توضیح (اختیاری)", "Description (optional)")}</span>
            <textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !form.title.trim() || !form.start}>
              {busy ? "…" : t("ذخیره", "Save")}
            </button>
            <button type="button" className="outline" onClick={() => setEditorOpen(false)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>
    </div>
  );
}
