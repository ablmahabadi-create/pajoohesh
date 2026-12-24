"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { Importance, PersonalNote, SavedOpportunity } from "@/lib/workspace-types";
import { IMPORTANCE_LEVELS } from "@/lib/workspace-types";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import { IMPORTANCE_LABELS, choiceLabel } from "./labels";
import {
  ConfirmDialog,
  FormDialog,
  FormFeedback,
  WsSelect,
  WsState,
  WsToolbar,
  useDebounced,
} from "./ui";

/**
 * R07 — personal notes on real /me/notes/: create, edit, delete with confirm,
 importance levels, next-action field, link to a related opportunity and
 client-side search over title/body/tag.
 */

type NotesData = {
  notes: PersonalNote[];
  savedTitles: Map<string, string>;
};

async function loadNotes(signal: AbortSignal): Promise<NotesData> {
  const notes = await api.me.notes.list({ page_size: WS_PAGE_MAX });
  const savedTitles = new Map<string, string>();
  try {
    const saved = await api.me.savedOpportunities.list({ page_size: WS_PAGE_MAX });
    (saved.results as SavedOpportunity[]).forEach((item) =>
      savedTitles.set(item.opportunity, item.opportunity_title || item.opportunity),
    );
  } catch {
    // The link picker just stays empty; notes still work.
  }
  return { notes: notes.results, savedTitles };
}

export function NotesContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadNotes, []);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [importanceFilter, setImportanceFilter] = useState<"all" | Importance>("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<PersonalNote | null>(null);
  const [form, setForm] = useState({
    title: "",
    body: "",
    tag: "",
    importance: "normal" as Importance,
    next_action: "",
    opportunity: "",
  });
  const [deleteTarget, setDeleteTarget] = useState<PersonalNote | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");

  const data = state.phase === "ready" ? state.data : null;

  const visible = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();
    return data.notes.filter((note) => {
      if (importanceFilter !== "all" && note.importance !== importanceFilter) return false;
      if (!query) return true;
      const haystack = `${note.title}\n${note.body}\n${note.tag}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [data, debouncedSearch, importanceFilter]);

  function openCreate() {
    setEditing(null);
    setForm({
      title: "",
      body: "",
      tag: "",
      importance: "normal",
      next_action: "",
      opportunity: "",
    });
    setFormError("");
    setEditorOpen(true);
  }

  function openEdit(note: PersonalNote) {
    setEditing(note);
    setForm({
      title: note.title,
      body: note.body,
      tag: note.tag,
      importance: note.importance,
      next_action: note.next_action,
      opportunity: note.opportunity ?? "",
    });
    setFormError("");
    setEditorOpen(true);
  }

  async function submit() {
    setBusy(true);
    setFormError("");
    const payload = {
      title: form.title.trim(),
      body: form.body,
      tag: form.tag.trim(),
      importance: form.importance,
      next_action: form.next_action.trim(),
      opportunity: form.opportunity || null,
    };
    try {
      if (editing) {
        await api.me.notes.update(editing.id, payload);
        setFeedback(t("یادداشت به‌روزرسانی شد.|Note updated."));
      } else {
        await api.me.notes.create(payload);
        setFeedback(t("یادداشت ثبت شد.|Note created."));
      }
      setEditorOpen(false);
      refresh();
    } catch (error) {
      const status = (error as { status?: number }).status;
      setFormError(
        status === 400
          ? t("عنوان یادداشت الزامی است.|The note title is required.")
          : t("ذخیره یادداشت ممکن نشد.|Could not save the note."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.me.notes.remove(deleteTarget.id);
      setFeedback(t("یادداشت حذف شد.|Note deleted."));
      setDeleteTarget(null);
      refresh();
    } catch {
      setFormError(t("حذف یادداشت ممکن نشد.|Could not delete the note."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button type="button" className="primary sm" onClick={openCreate}>
          <Plus size={15} aria-hidden="true" />
          {t("یادداشت جدید", "New note")}
        </button>
      </div>

      <WsToolbar
        search={search}
        onSearch={setSearch}
        searchLabel={t("جست‌وجو در یادداشت‌ها…", "Search notes…")}
      >
        <WsSelect
          label={t("اهمیت", "Importance")}
          value={importanceFilter}
          onChange={(value) => setImportanceFilter(value as "all" | Importance)}
          options={[
            { value: "all", label: t("همه", "All") },
            ...IMPORTANCE_LEVELS.map((value) => ({
              value,
              label: choiceLabel(IMPORTANCE_LABELS, value, en),
            })),
          ]}
        />
      </WsToolbar>

      <FormFeedback error={formError} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) =>
          visible.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>
                {data.notes.length === 0
                  ? t("یادداشتی ندارید|No notes yet")
                  : t("یادداشتی با این شرایط نیست|No notes match")}
              </strong>
              <p>
                {t(
                  "یادداشت‌ها می‌توانند به یک فرصت ذخیره‌شده گره بخورند.",
                  "Notes can be linked to one of your saved opportunities.",
                )}
              </p>
              {data.notes.length === 0 && (
                <div className="actions">
                  <button type="button" className="outline" onClick={openCreate}>
                    {t("نخستین یادداشت", "Write the first note")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <ul className="ws-list">
              {visible.map((note) => (
                <li className="ws-row" key={note.id}>
                  <div className="ws-row__main">
                    <p className="ws-row__title">{note.title}</p>
                    {note.body && (
                      <p className="muted clamp-3">{note.body}</p>
                    )}
                    <ul className="ws-row__meta">
                      <li>{formatDateDual(note.updated_at, lang)}</li>
                      <li>
                        <span
                          className={`badge badge--${
                            note.importance === "urgent"
                              ? "danger"
                              : note.importance === "high"
                                ? "warning"
                                : "neutral"
                          }`}
                        >
                          {choiceLabel(IMPORTANCE_LABELS, note.importance, en)}
                        </span>
                      </li>
                      {note.tag && <li>{t("برچسب", "Tag")}: {note.tag}</li>}
                      {note.next_action && (
                        <li>{t("گام بعدی", "Next")}: {note.next_action}</li>
                      )}
                      {note.opportunity && (
                        <li>
                          <Link href={`/${lang}/opportunities/${note.opportunity}`}>
                            {t("پیوند به فرصت", "Linked opportunity")}
                            {data.savedTitles.get(note.opportunity)
                              ? `: ${data.savedTitles.get(note.opportunity)}`
                              : ""}
                          </Link>
                        </li>
                      )}
                      {note.conference && (
                        <li>
                          <Link href={`/${lang}/conferences/${note.conference}`}>
                            {t("پیوند به همایش", "Linked conference")}
                          </Link>
                        </li>
                      )}
                    </ul>
                  </div>
                  <div className="ws-row__actions">
                    <button
                      type="button"
                      className="icon-action"
                      onClick={() => openEdit(note)}
                      aria-label={t("ویرایش یادداشت", "Edit note")}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-action"
                      onClick={() => setDeleteTarget(note)}
                      aria-label={t("حذف یادداشت", "Delete note")}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      />

      <FormDialog
        open={editorOpen}
        title={editing ? t("ویرایش یادداشت", "Edit note") : t("یادداشت جدید", "New note")}
        onClose={() => {
          setEditorOpen(false);
          setFormError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label>
            <span>{t("عنوان", "Title")}</span>
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
              maxLength={250}
            />
          </label>
          <label>
            <span>{t("متن یادداشت", "Body")}</span>
            <textarea
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
            />
          </label>
          <div className="ws-form-grid">
            <label>
              <span>{t("برچسب (اختیاری)", "Tag (optional)")}</span>
              <input
                value={form.tag}
                onChange={(event) => setForm({ ...form, tag: event.target.value })}
                maxLength={120}
              />
            </label>
            <label>
              <span>{t("اهمیت", "Importance")}</span>
              <select
                value={form.importance}
                onChange={(event) =>
                  setForm({ ...form, importance: event.target.value as Importance })
                }
              >
                {IMPORTANCE_LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {choiceLabel(IMPORTANCE_LABELS, value, en)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span>{t("گام بعدی (اختیاری)", "Next action (optional)")}</span>
            <input
              value={form.next_action}
              onChange={(event) => setForm({ ...form, next_action: event.target.value })}
              maxLength={300}
            />
          </label>
          <label>
            <span>{t("پیوند به فرصت (اختیاری)", "Link to opportunity (optional)")}</span>
            <select
              value={form.opportunity}
              onChange={(event) => setForm({ ...form, opportunity: event.target.value })}
            >
              <option value="">{t("بدون پیوند", "No link")}</option>
              {[...(data?.savedTitles.entries() ?? [])].map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !form.title.trim()}>
              {busy ? "…" : t("ذخیره", "Save")}
            </button>
            <button type="button" className="outline" onClick={() => setEditorOpen(false)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={t("حذف یادداشت؟", "Delete this note?")}
        description={deleteTarget?.title}
        confirmLabel={t("حذف", "Delete")}
        cancelLabel={t("انصراف", "Cancel")}
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
