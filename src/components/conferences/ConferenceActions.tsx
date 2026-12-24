"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BellPlus,
  Bookmark,
  BookmarkCheck,
  CalendarPlus,
  Download,
  FolderPlus,
  ListPlus,
  NotebookPen,
} from "lucide-react";
import { api, conferenceTitle } from "@/lib/api";
import type { ConferenceDetail, Folder, SavedConference } from "@/lib/api";
import { ensureAccessToken, readRefreshToken } from "@/lib/auth-session";
import { makeT } from "@/lib/discovery";

/**
 * R08: connect a conference to the signed-in researcher workspace using the
 * real /me/* APIs (saved conferences, folders, notes, planner, reminders and
 * calendar) plus the public ICS export. Signed-out visitors see a sign-in link.
 */
type Panel = "reminder" | "task" | "note" | "folder" | "calendar" | null;

function defaultDate(conf: ConferenceDetail): string {
  const base = conf.paper_deadline || conf.abstract_deadline || conf.start_date;
  if (!base) return "";
  const date = new Date(base);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("sv-SE", { timeZone: "Asia/Tehran" }).replace(" ", "T").slice(0, 16);
}

function defaultReminder(conf: ConferenceDetail): string {
  const base = conf.paper_deadline || conf.abstract_deadline || conf.start_date;
  if (!base) return "";
  const date = new Date(new Date(base).getTime() - 86400000);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("sv-SE", { timeZone: "Asia/Tehran" }).replace(" ", "T").slice(0, 16);
}

export function ConferenceActions({ conference, lang }: { conference: ConferenceDetail; lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const title = conferenceTitle(conference, lang);
  const [signedIn, setSignedIn] = useState<boolean | null>(() =>
    readRefreshToken() ? null : false,
  );
  const [saved, setSaved] = useState<SavedConference | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [remindAt, setRemindAt] = useState(() => defaultReminder(conference));
  const [taskTitle, setTaskTitle] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [folderId, setFolderId] = useState("");
  const [eventStart, setEventStart] = useState(() => defaultDate(conference));

  useEffect(() => {
    if (!readRefreshToken()) return;
    let active = true;
    (async () => {
      const token = await ensureAccessToken();
      if (!active) return;
      if (!token) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      try {
        const list = await api.me.savedConferences.list({ page_size: 100 });
        const match = list.results.find((row) => row.conference === conference.id) ?? null;
        if (active) setSaved(match);
      } catch {
        // The action buttons still work; saving retries the API call.
      }
    })();
    return () => {
      active = false;
    };
  }, [conference.id]);

  function authError(err: unknown): string {
    const status = (err as { status?: number }).status;
    if (status === 401) return t("نشست منقضی شده؛ دوباره وارد شوید.|Session expired; sign in again.");
    if (status === 403) return t("اجازه این عملیات را ندارید.|You do not have permission for this action.");
    return t("انجام عملیات ممکن نشد؛ دوباره تلاش کنید.|The action could not be completed; please retry.");
  }

  async function toggleSave() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (saved) {
        await api.me.savedConferences.remove(saved.id);
        setSaved(null);
        setMessage(t("از ذخیره‌ها حذف شد.|Removed from saved conferences."));
      } else {
        const created = await api.me.savedConferences.create({
          conference: conference.id,
          personal_status: "saved",
        });
        setSaved(created);
        setMessage(t("در ذخیره‌های میزکار ثبت شد.|Saved to your workspace."));
      }
    } catch (err) {
      setError(authError(err));
    } finally {
      setBusy(false);
    }
  }

  async function loadFolders() {
    if (folders.length > 0) return;
    try {
      const list = await api.me.folders.list({ page_size: 100 });
      setFolders(list.results);
      if (list.results[0]) setFolderId(list.results[0].id);
    } catch {
      setFolders([]);
    }
  }

  function openPanel(next: Exclude<Panel, null>) {
    setError("");
    setMessage("");
    setPanel(panel === next ? null : next);
    if (next === "folder") void loadFolders();
    if (next === "task" && !taskTitle) {
      setTaskTitle(t(`آماده‌سازی مقاله برای ${conference.acronym || title}`, `Prepare paper for ${conference.acronym || title}`));
    }
    if (next === "note" && !noteTitle) {
      setNoteTitle(t(`یادداشت ${conference.acronym || title}`, `Note on ${conference.acronym || title}`));
    }
  }

  async function submitPanel() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (panel === "reminder") {
        if (!remindAt) throw { status: 400 };
        await api.me.reminders.create({
          remind_at: new Date(remindAt).toISOString(),
          reminder_type: "custom",
          is_manual: true,
          notes: t(`یادآور ${title}`, `Reminder: ${title}`),
          conference: conference.id,
        });
        setMessage(t("یادآور در میزکار ثبت شد.|Reminder added to your workspace."));
      } else if (panel === "task") {
        await api.me.tasks.create({
          title: taskTitle.trim(),
          conference: conference.id,
          due_date: conference.paper_deadline || conference.start_date || null,
        });
        setMessage(t("وظیفه در برنامه‌ریز ثبت شد.|Task added to your planner."));
      } else if (panel === "note") {
        await api.me.notes.create({
          title: noteTitle.trim(),
          body: noteBody,
          conference: conference.id,
        });
        setMessage(t("یادداشت ذخیره شد.|Note saved."));
      } else if (panel === "folder") {
        if (!folderId) throw { status: 400 };
        await api.me.folderItems.create({ folder: folderId, conference: conference.id });
        setMessage(t("همایش به پوشه افزوده شد.|Conference added to the folder."));
      } else if (panel === "calendar") {
        if (!eventStart) throw { status: 400 };
        await api.me.calendar.create({
          event_kind: "conference_deadline",
          title: t(`مهلت ${conference.acronym || title}`, `${conference.acronym || title} deadline`),
          start: new Date(eventStart).toISOString(),
          conference: conference.id,
        });
        setMessage(t("رویداد در تقویم میزکار ثبت شد.|Event added to your workspace calendar."));
      }
      setPanel(null);
    } catch (err) {
      setError(authError(err));
    } finally {
      setBusy(false);
    }
  }

  const icsUrl = api.conferences.icsUrl(conference.id);

  return (
    <div className="conf-actions">
      {signedIn === false ? (
        <p className="muted">
          <Link href={`/${lang}/login`}>{t("برای ذخیره و یادآوری وارد شوید", "Sign in to save and set reminders")}</Link>
        </p>
      ) : (
        <div className="conf-action-row" role="group" aria-label={t("اقدامات میزکار|Workspace actions")}>
          <button type="button" className="primary sm" onClick={toggleSave} disabled={busy || signedIn === null}>
            {saved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
            {saved ? t("ذخیره‌شده", "Saved") : t("ذخیره در میزکار", "Save to workspace")}
          </button>
          <button type="button" className="outline sm" onClick={() => openPanel("reminder")} disabled={busy}>
            <BellPlus size={15} aria-hidden="true" /> {t("یادآور", "Reminder")}
          </button>
          <button type="button" className="outline sm" onClick={() => openPanel("task")} disabled={busy}>
            <ListPlus size={15} aria-hidden="true" /> {t("وظیفه", "Task")}
          </button>
          <button type="button" className="outline sm" onClick={() => openPanel("note")} disabled={busy}>
            <NotebookPen size={15} aria-hidden="true" /> {t("یادداشت", "Note")}
          </button>
          <button type="button" className="outline sm" onClick={() => openPanel("folder")} disabled={busy}>
            <FolderPlus size={15} aria-hidden="true" /> {t("پوشه", "Folder")}
          </button>
          <button type="button" className="outline sm" onClick={() => openPanel("calendar")} disabled={busy}>
            <CalendarPlus size={15} aria-hidden="true" /> {t("تقویم", "Calendar")}
          </button>
        </div>
      )}
      <a className="outline sm" href={icsUrl} download>
        <Download size={15} aria-hidden="true" /> {t("خروجی ICS", "ICS export")}
      </a>

      {panel && (
        <form
          className="conf-inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitPanel();
          }}
        >
          {panel === "reminder" && (
            <label>
              <span>{t("زمان یادآوری", "Remind at")}</span>
              <input type="datetime-local" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} required />
            </label>
          )}
          {panel === "task" && (
            <label>
              <span>{t("عنوان وظیفه", "Task title")}</span>
              <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required maxLength={300} />
            </label>
          )}
          {panel === "note" && (
            <>
              <label>
                <span>{t("عنوان یادداشت", "Note title")}</span>
                <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} required maxLength={250} />
              </label>
              <label>
                <span>{t("متن یادداشت", "Note body")}</span>
                <textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} rows={3} />
              </label>
            </>
          )}
          {panel === "folder" && (
            <label>
              <span>{t("پوشه", "Folder")}</span>
              <select value={folderId} onChange={(e) => setFolderId(e.target.value)} required>
                {folders.length === 0 && <option value="">{t("پوشه‌ای ندارید", "No folders yet")}</option>}
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {panel === "calendar" && (
            <label>
              <span>{t("زمان رویداد (پیش‌فرض: مهلت مقاله)", "Event time (defaults to paper deadline)")}</span>
              <input type="datetime-local" value={eventStart} onChange={(e) => setEventStart(e.target.value)} required />
            </label>
          )}
          <div className="conf-inline-actions">
            <button type="submit" className="primary sm" disabled={busy}>
              {busy ? "…" : t("ثبت", "Add")}
            </button>
            <button type="button" className="outline sm" onClick={() => setPanel(null)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="conf-success" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
