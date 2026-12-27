"use client";

import { useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { ensureAccessToken } from "@/lib/auth-session";

const IMPORT_FIELDS: Record<string, string[]> = {
  notes: ["id", "title", "body", "tag", "importance", "next_action", "conference"],
  tasks: [
    "id",
    "title",
    "description",
    "due_date",
    "priority",
    "status",
    "notes",
    "reminder_date",
    "conference",
  ],
  saved_searches: [
    "id",
    "name",
    "query",
    "filters",
    "description",
    "collection_type",
    "sorting",
    "language",
  ],
  folders: ["id", "name", "description", "color", "icon"],
  reminders: [
    "id",
    "remind_at",
    "notes",
    "reminder_type",
    "is_manual",
    "is_active",
    "opportunity",
    "conference",
  ],
  calendar_events: [
    "id",
    "event_kind",
    "title",
    "start",
    "end",
    "all_day",
    "timezone",
    "description",
    "opportunity",
    "conference",
  ],
  saved_conferences: [
    "conference",
    "personal_status",
    "personal_notes",
    "next_action",
    "internal_deadline",
    "personal_tags",
  ],
  folder_items: ["folder", "opportunity", "conference"],
};

type ImportCounts = Record<string, Record<string, number>>;

function normalizeImportPayload(input: unknown): Record<string, unknown> | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const source = input as Record<string, unknown>;
  const payload: Record<string, unknown> = { version: 1, mode: "merge" };
  for (const [section, allowed] of Object.entries(IMPORT_FIELDS)) {
    const rows = source[section];
    if (!Array.isArray(rows)) continue;
    payload[section] = rows.map((row) => {
      if (!row || typeof row !== "object") return {};
      const record = row as Record<string, unknown>;
      const picked: Record<string, unknown> = {};
      for (const key of allowed) {
        if (record[key] !== undefined) picked[key] = record[key];
      }
      return picked;
    });
  }
  const hasSection = Object.keys(IMPORT_FIELDS).some((section) => Array.isArray(payload[section]));
  return hasSection ? payload : null;
}

function countRows(values: Record<string, number> | undefined): string {
  if (!values) return "";
  const entries = Object.entries(values);
  if (entries.length === 0) return "";
  return entries.map(([field, value]) => `${field}: ${value}`).join(" · ");
}

export function DataPrivacyClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const [exporting, setExporting] = useState("");
  const [exportError, setExportError] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [importName, setImportName] = useState("");
  const [importPayload, setImportPayload] = useState<Record<string, unknown> | null>(null);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [preview, setPreview] = useState<ImportCounts | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");

  async function download(output: "json" | "csv" | "ics") {
    if (exporting) return;
    setExporting(output);
    setExportError("");
    setExportMessage("");
    try {
      await ensureAccessToken();
      const { blob, filename } = await api.me.exportFile(output);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportMessage(en ? `Downloaded ${filename}.` : `فایل ${filename} دریافت شد.`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : en ? "Export failed." : "خروجی گرفتن ممکن نشد.");
    } finally {
      setExporting("");
    }
  }

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPreview(null);
    setImportError("");
    setImportMessage("");
    setImportPayload(null);
    setImportName("");
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const normalized = normalizeImportPayload(parsed);
      if (!normalized) {
        throw new Error(
          en
            ? "The file has no importable sections (notes, tasks, folders, sessions, saved conferences, folder items)."
            : "فایل هیچ بخش قابل ورودی ندارد (یادداشت، وظیفه، پوشه، نشست، همایش ذخیره‌شده، آیتم پوشه).",
        );
      }
      setImportPayload(normalized);
      setImportName(file.name);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : en ? "Could not read the file." : "خواندن فایل ممکن نشد.",
      );
    }
  }

  async function runImport(apply: boolean) {
    if (!importPayload || importing) return;
    if (apply && replaceExisting) {
      const confirmed = window.confirm(
        en
          ? "Replace existing notes, tasks, folders, saved searches, reminders, calendar events, saved conferences and folder items?"
          : "داده‌های فعلی (یادداشت‌ها، وظیفه‌ها، پوشه‌ها، جست‌وجوهای ذخیره‌شده، یادآورها، رویدادها، همایش‌های ذخیره‌شده و آیتم‌های پوشه) جایگزین شوند؟",
      );
      if (!confirmed) return;
    }
    setImporting(true);
    setImportError("");
    setImportMessage("");
    try {
      await ensureAccessToken();
      const body = {
        ...importPayload,
        preview: !apply,
        mode: apply && replaceExisting ? "replace" : "merge",
        confirm_replace: apply && replaceExisting,
      };
      const result = await api.me.importData(body);
      const counts = result.results as ImportCounts | undefined;
      if (apply) {
        setPreview(null);
        setImportPayload(null);
        setImportName("");
        setImportMessage(
          en
            ? "Import applied. Review the workspace pages to confirm the new items."
            : "ورود داده انجام شد. برای اطمینان، صفحه‌های میزکار را ببینید.",
        );
      } else {
        setPreview(counts ?? null);
      }
    } catch (err) {
      let text = err instanceof Error ? err.message : en ? "Import failed." : "ورود داده ممکن نشد.";
      if (err instanceof ApiError && err.details && typeof err.details === "object") {
        const details = err.details as { import_errors?: unknown; fieldErrors?: unknown };
        const fieldErrors = Object.entries(err.details as Record<string, unknown>)
          .filter(([key]) => !["error", "detail", "code", "request_id", "import_errors"].includes(key))
          .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(" ") : String(value)}`)
          .join(" · ");
        if (details.import_errors) {
          text += ` — ${JSON.stringify(details.import_errors)}`;
        } else if (fieldErrors) {
          text += ` — ${fieldErrors}`;
        }
      }
      setImportError(text);
    } finally {
      setImporting(false);
    }
  }

  async function requestDeletion() {
    if (deleting) return;
    const confirmed = window.confirm(
      en
        ? "Send a data deletion request for review?"
        : "درخواست حذف داده‌ها برای بررسی ثبت شود؟",
    );
    if (!confirmed) return;
    setDeleting(true);
    setDeleteError("");
    setDeleteMessage("");
    try {
      await ensureAccessToken();
      const result = await api.me.dataDeletion(reason.trim());
      const tracking = typeof result.tracking_id === "string" ? result.tracking_id : "";
      setDeleteMessage(
        en
          ? `Request recorded for review. Tracking code: ${tracking}`
          : `درخواست برای بررسی ثبت شد. کد پیگیری: ${tracking}`,
      );
      setReason("");
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : en ? "Could not record the request." : "ثبت درخواست ممکن نشد.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="panel-stack">
      <div className="panel">
        <h3>{en ? "Export your data" : "خروجی گرفتن از داده‌ها"}</h3>
        <p className="muted">
          {en
            ? "Download your profile, preferences, saved items, notes, tasks, folders, calendar, reminders, saved searches and conferences."
            : "پروفایل، ترجیحات، ذخیره‌ها، یادداشت‌ها، وظیفه‌ها، پوشه‌ها، تقویم، یادآورها، جست‌وجوها و همایش‌های ذخیره‌شده‌تان را دریافت کنید."}
        </p>
        {exportError && <p className="form-error" role="alert">{exportError}</p>}
        {exportMessage && <p className="form-success" role="status">{exportMessage}</p>}
        <div className="actions">
          <button
            className="outline"
            type="button"
            onClick={() => download("json")}
            disabled={Boolean(exporting)}
          >
            {exporting === "json" ? "…" : en ? "Export JSON" : "خروجی JSON"}
          </button>
          <button
            className="outline"
            type="button"
            onClick={() => download("csv")}
            disabled={Boolean(exporting)}
          >
            {exporting === "csv" ? "…" : en ? "Export CSV (ZIP)" : "خروجی CSV (ZIP)"}
          </button>
          <button
            className="outline"
            type="button"
            onClick={() => download("ics")}
            disabled={Boolean(exporting)}
          >
            {exporting === "ics" ? "…" : en ? "Export calendar (ICS)" : "خروجی تقویم (ICS)"}
          </button>
        </div>
      </div>

      <div className="panel">
        <h3>{en ? "Import data" : "ورود داده"}</h3>
        <p className="muted">
          {en
            ? "Choose a JSON export file. Preview first, then apply. Invalid rows cancel the whole import."
            : "فایل JSON خروجی را انتخاب کنید. اول پیش‌نمایش را ببینید و بعد اعمال کنید. هر ردیف نامعتبر کل ورود را لغو می‌کند."}
        </p>
        <label>
          {en ? "Export file (JSON)" : "فایل خروجی (JSON)"}
          <input type="file" accept="application/json,.json" onChange={onFileChange} />
        </label>
        {importName && (
          <p className="muted">{en ? `Selected file: ${importName}` : `فایل انتخاب‌شده: ${importName}`}</p>
        )}
        <label className="check-row">
          <input
            type="checkbox"
            checked={replaceExisting}
            onChange={(event) => setReplaceExisting(event.target.checked)}
          />
          <span>{en ? "Replace existing imported sections" : "جایگزینی بخش‌های ورودی موجود"}</span>
        </label>
        {importError && <p className="form-error" role="alert">{importError}</p>}
        {importMessage && (
          <p className="form-success" role="status">
            {importMessage}{" "}
            <Link href={`/${lang}/workspace`}>{en ? "Open workspace" : "باز کردن میزکار"}</Link>
          </p>
        )}
        {preview && (
          <div className="card">
            <strong>{en ? "Preview (nothing saved yet)" : "پیش‌نمایش (هنوز چیزی ذخیره نشده)"}</strong>
            <ul>
              {Object.entries(preview).map(([section, values]) => (
                <li key={section}>
                  <bdi>{section}</bdi>: {countRows(values)}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="actions">
          <button
            className="outline"
            type="button"
            onClick={() => runImport(false)}
            disabled={!importPayload || importing}
          >
            {importing ? "…" : en ? "Preview import" : "پیش‌نمایش ورود"}
          </button>
          <button
            className="primary"
            type="button"
            onClick={() => runImport(true)}
            disabled={!importPayload || importing}
          >
            {importing ? "…" : en ? "Apply import" : "اعمال ورود داده"}
          </button>
        </div>
      </div>

      <div className="panel">
        <h3>{en ? "Delete my data" : "حذف داده‌های من"}</h3>
        <p className="muted">
          {en
            ? "This records a deletion request for review. It does not erase data immediately."
            : "این کار فقط درخواست حذف داده‌ها را برای بررسی ثبت می‌کند و داده‌ها را فوراً پاک نمی‌کند."}
        </p>
        {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
        {deleteMessage && <p className="form-success" role="status">{deleteMessage}</p>}
        <label>
          {en ? "Reason (optional)" : "دلیل (اختیاری)"}
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} />
        </label>
        <button className="outline" type="button" onClick={requestDeletion} disabled={deleting}>
          {deleting ? "…" : en ? "Request data deletion" : "ثبت درخواست حذف داده‌ها"}
        </button>
      </div>
    </div>
  );
}
