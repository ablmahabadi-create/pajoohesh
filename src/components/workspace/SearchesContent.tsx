"use client";

import { useMemo, useState } from "react";
import { Pencil, Play, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { SavedSearch } from "@/lib/workspace-types";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import {
  ConfirmDialog,
  FormDialog,
  FormFeedback,
  WsState,
  WsToolbar,
  useDebounced,
} from "./ui";

/**
 * R07 — saved searches (/me/saved-searches/). Run-again rebuilds the real
 * opportunities URL from the stored query + filters (same parameter names the
 * discovery pages accept); edit, rename, activate/deactivate and delete all
 * hit the real API.
 */

/** Map a stored saved-search record back to an opportunities page URL. */
function runUrl(lang: string, saved: SavedSearch): string {
  const params = new URLSearchParams();
  const push = (key: string, value: unknown) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== "" && item !== null && item !== undefined)
          params.append(key, String(item));
      });
      return;
    }
    params.append(key, String(value));
  };
  push("q", saved.query);
  const filters = saved.filters ?? {};
  push("mode", filters.mode);
  if (filters.title_only) params.append("title_only", "1");
  push("collection_type", saved.collection_type || filters.collection_type);
  push("opportunity_type", filters.opportunity_type);
  push("acceptance_status", filters.acceptance_status);
  push("country", filters.country);
  push("discipline", filters.discipline);
  push("organization", filters.organization);
  push("applicant_type", filters.applicant_type);
  push("academic_degree", filters.academic_degree);
  push("career_stage", filters.career_stage);
  push("support_type", filters.support_type);
  if (filters.co_funding_required) params.append("co_funding_required", "true");
  push("validity_status", filters.validity_status);
  push("currency", filters.currency);
  push("min_amount", filters.min_amount);
  push("max_amount", filters.max_amount);
  push("published_after", filters.published_after);
  push("published_before", filters.published_before);
  push("deadline_after", filters.deadline_after);
  push("deadline_before", filters.deadline_before);
  push("ordering", saved.sorting);
  return `/${lang}/opportunities?${params.toString()}`;
}

export function SearchesContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(
    async (signal) => (await api.me.savedSearches.list({ page_size: WS_PAGE_MAX })).results,
    [],
  );

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<SavedSearch | null>(null);
  const [form, setForm] = useState({ name: "", description: "", query: "" });
  const [deleteTarget, setDeleteTarget] = useState<SavedSearch | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");

  const data = state.phase === "ready" ? state.data : null;
  const visible = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();
    return data.filter(
      (saved) =>
        !query ||
        `${saved.name} ${saved.query} ${saved.description}`.toLowerCase().includes(query),
    );
  }, [data, debouncedSearch]);

  async function submit() {
    setBusy(true);
    setFormError("");
    try {
      if (editing) {
        await api.me.savedSearches.update(editing.id, {
          name: form.name.trim(),
          description: form.description,
          query: form.query.trim(),
        });
        setFeedback(t("جست‌وجوی ذخیره‌شده به‌روزرسانی شد.|Saved search updated."));
      } else {
        await api.me.savedSearches.create({
          name: form.name.trim(),
          description: form.description,
          query: form.query.trim(),
          language: lang,
        });
        setFeedback(t("جست‌وجو ذخیره شد.|Search saved."));
      }
      setEditorOpen(false);
      refresh();
    } catch {
      setFormError(t("ذخیره جست‌وجو ممکن نشد.|Could not save the search."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(saved: SavedSearch) {
    setBusy(true);
    try {
      await api.me.savedSearches.update(saved.id, { is_active: !saved.is_active });
      refresh();
    } catch {
      setFormError(t("تغییر وضعیت ممکن نشد.|Could not change the state."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.me.savedSearches.remove(deleteTarget.id);
      setFeedback(t("جست‌وجوی ذخیره‌شده حذف شد.|Saved search deleted."));
      setDeleteTarget(null);
      refresh();
    } catch {
      setFormError(t("حذف ممکن نشد.|Could not delete the item."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button
          type="button"
          className="primary sm"
          onClick={() => {
            setEditing(null);
            setForm({ name: "", description: "", query: "" });
            setFormError("");
            setEditorOpen(true);
          }}
        >
          <Plus size={15} aria-hidden="true" />
          {t("جست‌وجوی جدید", "New saved search")}
        </button>
      </div>

      <WsToolbar
        search={search}
        onSearch={setSearch}
        searchLabel={t("جست‌وجو در جست‌وجوهای ذخیره‌شده…", "Search saved searches…")}
      />
      <FormFeedback error={formError} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) =>
          visible.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>
                {data.length === 0
                  ? t("جست‌وجوی ذخیره‌شده‌ای ندارید|No saved searches yet")
                  : t("موردی با این شرایط نیست|Nothing matches")}
              </strong>
              <p>
                {t(
                  "در صفحه فرصت‌ها و جست‌وجو، دکمه «ذخیره جست‌وجو» همین فهرست را می‌سازد.",
                  "The “Save search” button on the opportunities and search pages fills this list.",
                )}
              </p>
            </div>
          ) : (
            <ul className="ws-list">
              {visible.map((saved) => (
                <li className="ws-row" key={saved.id}>
                  <div className="ws-row__main">
                    <p className="ws-row__title">{saved.name}</p>
                    <ul className="ws-row__meta">
                      {saved.query && <li>{t("عبارت", "Query")}: <bdi>{saved.query}</bdi></li>}
                      {saved.last_result_count !== null && (
                        <li>
                          {t("آخرین نتیجه", "Last results")}{" "}
                          {saved.last_result_count.toLocaleString(en ? "en" : "fa-IR")}
                        </li>
                      )}
                      {saved.last_executed_at && (
                        <li>{formatDateDual(saved.last_executed_at, lang)}</li>
                      )}
                      <li>
                        <span className={`badge badge--${saved.is_active ? "success" : "neutral"}`}>
                          {saved.is_active ? t("فعال", "Active") : t("غیرفعال", "Inactive")}
                        </span>
                      </li>
                    </ul>
                    {saved.description && <p className="muted">{saved.description}</p>}
                  </div>
                  <div className="ws-row__actions">
                    <a className="outline sm" href={runUrl(lang, saved)}>
                      <Play size={14} aria-hidden="true" />
                      {t("اجرا", "Run")}
                    </a>
                    <button
                      type="button"
                      className="outline sm"
                      disabled={busy}
                      onClick={() => toggleActive(saved)}
                    >
                      {saved.is_active ? t("خاموش", "Deactivate") : t("روشن", "Activate")}
                    </button>
                    <button
                      type="button"
                      className="icon-action"
                      aria-label={t("ویرایش", "Edit")}
                      onClick={() => {
                        setEditing(saved);
                        setForm({
                          name: saved.name,
                          description: saved.description,
                          query: saved.query,
                        });
                        setFormError("");
                        setEditorOpen(true);
                      }}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-action"
                      aria-label={t("حذف", "Delete")}
                      onClick={() => setDeleteTarget(saved)}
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
        title={editing ? t("ویرایش جست‌وجو", "Edit saved search") : t("جست‌وجوی جدید", "New saved search")}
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
            <span>{t("نام", "Name")}</span>
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              maxLength={250}
            />
          </label>
          <label>
            <span>{t("عبارت جست‌وجو", "Search query")}</span>
            <input
              value={form.query}
              onChange={(event) => setForm({ ...form, query: event.target.value })}
              maxLength={500}
            />
          </label>
          <label>
            <span>{t("توضیح", "Description")}</span>
            <textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !form.name.trim()}>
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
        title={t("حذف جست‌وجوی ذخیره‌شده؟", "Delete this saved search?")}
        description={deleteTarget?.name}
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
