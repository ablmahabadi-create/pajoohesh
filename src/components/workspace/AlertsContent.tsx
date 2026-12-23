"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type {
  AlertChannel,
  AlertEvent,
  AlertFrequency,
  AlertRule,
  SavedSearch,
} from "@/lib/workspace-types";
import {
  ALERT_CHANNELS,
  ALERT_EVENTS,
  ALERT_FREQUENCIES,
} from "@/lib/workspace-types";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import {
  ALERT_CHANNEL_LABELS,
  ALERT_EVENT_LABELS,
  ALERT_FREQUENCY_LABELS,
  choiceLabel,
} from "./labels";
import {
  ConfirmDialog,
  FormDialog,
  FormFeedback,
  WsBadge,
  WsState,
} from "./ui";

/**
 * R07 — alert rules (/me/alert-rules/). Rules reference saved searches and
 * choose which alert events they watch, how often and on which channel.
 * Create, edit, activate/deactivate and delete all use the real API.
 */

export function AlertsContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(async () => {
    const [rules, searches] = await Promise.all([
      api.me.alertRules.list({ page_size: WS_PAGE_MAX }),
      api.me.savedSearches.list({ page_size: WS_PAGE_MAX }),
    ]);
    return { rules: rules.results, searches: searches.results };
  }, []);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AlertRule | null>(null);
  const [form, setForm] = useState({
    saved_search: "",
    frequency: "daily" as AlertFrequency,
    channel: "in_app" as AlertChannel,
    event_types: ["new_opportunity"] as AlertEvent[],
  });
  const [deleteTarget, setDeleteTarget] = useState<AlertRule | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");

  const data = state.phase === "ready" ? state.data : null;

  async function submit() {
    setBusy(true);
    setFormError("");
    try {
      const payload = {
        saved_search: form.saved_search || null,
        frequency: form.frequency,
        channel: form.channel,
        event_types: form.event_types,
        language: lang,
      };
      if (editing) {
        await api.me.alertRules.update(editing.id, payload);
        setFeedback(t("قانون هشدار به‌روزرسانی شد.|Alert rule updated."));
      } else {
        await api.me.alertRules.create(payload);
        setFeedback(t("قانون هشدار ساخته شد.|Alert rule created."));
      }
      setEditorOpen(false);
      refresh();
    } catch {
      setFormError(t("ذخیره قانون هشدار ممکن نشد.|Could not save the alert rule."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(rule: AlertRule) {
    setBusy(true);
    try {
      await api.me.alertRules.update(rule.id, { is_active: !rule.is_active });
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
      await api.me.alertRules.remove(deleteTarget.id);
      setFeedback(t("قانون هشدار حذف شد.|Alert rule deleted."));
      setDeleteTarget(null);
      refresh();
    } catch {
      setFormError(t("حذف ممکن نشد.|Could not delete the item."));
    } finally {
      setBusy(false);
    }
  }

  function toggleEvent(event: AlertEvent) {
    setForm((previous) => ({
      ...previous,
      event_types: previous.event_types.includes(event)
        ? previous.event_types.filter((item) => item !== event)
        : [...previous.event_types, event],
    }));
  }

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button
          type="button"
          className="primary sm"
          onClick={() => {
            setEditing(null);
            setForm({
              saved_search: "",
              frequency: "daily",
              channel: "in_app",
              event_types: ["new_opportunity"],
            });
            setFormError("");
            setEditorOpen(true);
          }}
        >
          <Plus size={15} aria-hidden="true" />
          {t("قانون هشدار جدید", "New alert rule")}
        </button>
      </div>

      <FormFeedback error={formError} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) =>
          data.rules.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>{t("قانون هشداری ندارید|No alert rules yet")}</strong>
              <p>
                {t(
                  "با یک قانون هشدار، تغییرات فرصت‌ها و مهلت‌های نزدیک به شما خبر داده می‌شود.",
                  "An alert rule reports opportunity changes and approaching deadlines to you.",
                )}
              </p>
            </div>
          ) : (
            <ul className="ws-list">
              {data.rules.map((rule) => {
                const searchName = data.searches.find(
                  (saved: SavedSearch) => saved.id === rule.saved_search,
                )?.name;
                return (
                  <li className="ws-row" key={rule.id}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">
                        {searchName
                          ? `${t("هشدار برای", "Alert for")} «${searchName}»`
                          : t("هشدار عمومی فرصت‌ها", "General opportunity alert")}
                      </p>
                      <ul className="ws-row__meta">
                        <li>
                          <WsBadge tone={rule.is_active ? "success" : "neutral"}>
                            {rule.is_active ? t("فعال", "Active") : t("غیرفعال", "Inactive")}
                          </WsBadge>
                        </li>
                        <li>{choiceLabel(ALERT_FREQUENCY_LABELS, rule.frequency, en)}</li>
                        <li>{choiceLabel(ALERT_CHANNEL_LABELS, rule.channel, en)}</li>
                        <li>
                          {rule.event_types
                            .map((event) => choiceLabel(ALERT_EVENT_LABELS, event, en))
                            .join(en ? ", " : "، ") || "—"}
                        </li>
                        {rule.last_run_at && <li>{formatDateDual(rule.last_run_at, lang)}</li>}
                      </ul>
                    </div>
                    <div className="ws-row__actions">
                      <button
                        type="button"
                        className="outline sm"
                        disabled={busy}
                        onClick={() => toggleActive(rule)}
                      >
                        {rule.is_active ? t("خاموش", "Deactivate") : t("روشن", "Activate")}
                      </button>
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={t("ویرایش", "Edit")}
                        onClick={() => {
                          setEditing(rule);
                          setForm({
                            saved_search: rule.saved_search ?? "",
                            frequency: rule.frequency,
                            channel: rule.channel,
                            event_types: rule.event_types.length
                              ? [...rule.event_types]
                              : ["new_opportunity"],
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
                        onClick={() => setDeleteTarget(rule)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        }
      />

      <FormDialog
        open={editorOpen}
        title={editing ? t("ویرایش قانون هشدار", "Edit alert rule") : t("قانون هشدار جدید", "New alert rule")}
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
            <span>{t("جست‌وجوی مرتبط (اختیاری)", "Linked saved search (optional)")}</span>
            <select
              value={form.saved_search}
              onChange={(event) => setForm({ ...form, saved_search: event.target.value })}
            >
              <option value="">{t("همه فرصت‌ها", "All opportunities")}</option>
              {(data?.searches ?? []).map((saved) => (
                <option key={saved.id} value={saved.id}>
                  {saved.name}
                </option>
              ))}
            </select>
          </label>
          <div className="ws-form-grid">
            <label>
              <span>{t("دوره اطلاع‌رسانی", "Frequency")}</span>
              <select
                value={form.frequency}
                onChange={(event) =>
                  setForm({ ...form, frequency: event.target.value as AlertFrequency })
                }
              >
                {ALERT_FREQUENCIES.map((value) => (
                  <option key={value} value={value}>
                    {choiceLabel(ALERT_FREQUENCY_LABELS, value, en)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("کانال", "Channel")}</span>
              <select
                value={form.channel}
                onChange={(event) =>
                  setForm({ ...form, channel: event.target.value as AlertChannel })
                }
              >
                {ALERT_CHANNELS.map((value) => (
                  <option key={value} value={value}>
                    {choiceLabel(ALERT_CHANNEL_LABELS, value, en)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <fieldset className="ws-form">
            <legend>{t("رویدادهای تحت نظر", "Watched events")}</legend>
            {ALERT_EVENTS.map((event) => (
              <label key={event} className="ws-form-check">
                <input
                  type="checkbox"
                  checked={form.event_types.includes(event)}
                  onChange={() => toggleEvent(event)}
                />
                <span>{choiceLabel(ALERT_EVENT_LABELS, event, en)}</span>
              </label>
            ))}
          </fieldset>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || form.event_types.length === 0}>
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
        title={t("حذف قانون هشدار؟", "Delete this alert rule?")}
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
