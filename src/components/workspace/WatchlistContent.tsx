"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type {
  Country,
  Discipline,
  Organization,
  ResearchProgram,
  Watchlist,
  WatchlistType,
} from "@/lib/api";
import { WATCHLIST_TYPES } from "@/lib/workspace-types";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import { WATCHLIST_TYPE_LABELS, choiceLabel } from "./labels";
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
 * R07 — watchlists (/me/watchlists/). A watch targets one organization,
 * discipline, country or program; target names resolve from the real atlas
 * endpoints. Create (type + target + notify toggle) and delete are the real
 * API actions the backend exposes.
 */

type WatchlistData = {
  watches: Watchlist[];
  targetNames: Map<string, string>;
};

async function loadWatchlist(signal: AbortSignal): Promise<WatchlistData> {
  const list = await api.me.watchlists.list({ page_size: WS_PAGE_MAX });
  const watches = list.results;
  const targetNames = new Map<string, string>();

  const [orgIds, disciplineIds, countryIds, programIds] = [
    watches.filter((watch) => watch.watch_type === "organization").map((watch) => watch.organization),
    watches.filter((watch) => watch.watch_type === "discipline").map((watch) => watch.discipline),
    watches.filter((watch) => watch.watch_type === "country").map((watch) => watch.country),
    watches.filter((watch) => watch.watch_type === "program").map((watch) => watch.program),
  ];

  const jobs: Array<Promise<void>> = [];
  const enrich = async <T extends { id: number }>(
    ids: Array<number | null>,
    fetcher: () => Promise<{ results: T[] }>,
    nameOf: (item: T) => string,
  ) => {
    const unique = [...new Set(ids.filter((id): id is number => id !== null))];
    if (unique.length === 0) return;
    try {
      const page = await fetcher();
      page.results
        .filter((item) => unique.includes(item.id))
        .forEach((item) => targetNames.set(String(item.id), nameOf(item)));
    } catch {
      // Names stay missing; the type label still renders.
    }
  };

  jobs.push(
    enrich(
      orgIds,
      () => api.organizations.list({ page_size: WS_PAGE_MAX }),
      (org: Organization) => org.name_fa || org.name,
    ),
  );
  jobs.push(
    enrich(
      disciplineIds,
      () => api.disciplines.list({ page_size: WS_PAGE_MAX }),
      (discipline: Discipline) => `${discipline.name_fa} / ${discipline.name_en}`,
    ),
  );
  jobs.push(
    enrich(
      countryIds,
      () => api.countries.list({ page_size: WS_PAGE_MAX }),
      (country: Country) => country.name_fa,
    ),
  );
  jobs.push(
    enrich(
      programIds,
      () => api.programs.list({ page_size: WS_PAGE_MAX }),
      (program: ResearchProgram) => program.name,
    ),
  );

  await Promise.allSettled(jobs);
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  return { watches, targetNames };
}

export function WatchlistContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadWatchlist, []);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState({
    watch_type: "country" as WatchlistType,
    target: "",
    notify: true,
  });
  const [targets, setTargets] = useState<Array<{ id: number; label: string }>>([]);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Watchlist | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");

  const data = state.phase === "ready" ? state.data : null;
  const visible = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();
    return data.watches.filter((watch) => {
      if (!query) return true;
      const name = data.targetNames.get(String(
        watch.organization ?? watch.discipline ?? watch.country ?? watch.program ?? "",
      )) ?? "";
      return `${choiceLabel(WATCHLIST_TYPE_LABELS, watch.watch_type, en)} ${name}`
        .toLowerCase()
        .includes(query);
    });
  }, [data, debouncedSearch, en]);

  function loadTargets(type: WatchlistType) {
    setTargets([]);
    setTargetsLoading(true);
    const fetchers: Record<WatchlistType, () => Promise<Array<{ id: number; label: string }>>> = {
      organization: async () =>
        (await api.organizations.list({ page_size: WS_PAGE_MAX })).results.map((org) => ({
          id: org.id,
          label: org.name_fa || org.name,
        })),
      discipline: async () =>
        (await api.disciplines.list({ page_size: WS_PAGE_MAX })).results.map((item) => ({
          id: item.id,
          label: `${item.name_fa} / ${item.name_en}`,
        })),
      country: async () =>
        (await api.countries.list({ page_size: WS_PAGE_MAX })).results.map((item) => ({
          id: item.id,
          label: item.name_fa,
        })),
      program: async () =>
        (await api.programs.list({ page_size: WS_PAGE_MAX })).results.map((item) => ({
          id: item.id,
          label: item.name,
        })),
    };
    fetchers[type]()
      .then(setTargets)
      .catch(() => setTargets([]))
      .finally(() => setTargetsLoading(false));
  }

  async function submit() {
    setBusy(true);
    setFormError("");
    const payload = {
      watch_type: form.watch_type,
      organization: form.watch_type === "organization" ? Number(form.target) : null,
      discipline: form.watch_type === "discipline" ? Number(form.target) : null,
      country: form.watch_type === "country" ? Number(form.target) : null,
      program: form.watch_type === "program" ? Number(form.target) : null,
      notify: form.notify,
    };
    try {
      await api.me.watchlists.create(payload);
      setFeedback(t("دیده‌بان ثبت شد.|Watch created."));
      setEditorOpen(false);
      refresh();
    } catch (error) {
      const status = (error as { status?: number }).status;
      setFormError(
        status === 400
          ? t("برای این نوع دیده‌بان، انتخاب هدف الزامی است.|A target is required for this watch type.")
          : t("ذخیره دیده‌بان ممکن نشد.|Could not save the watch."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.me.watchlists.remove(deleteTarget.id);
      setFeedback(t("دیده‌بان حذف شد.|Watch deleted."));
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
            setForm({ watch_type: "country", target: "", notify: true });
            setFormError("");
            setEditorOpen(true);
            loadTargets("country");
          }}
        >
          <Plus size={15} aria-hidden="true" />
          {t("دیده‌بان جدید", "New watch")}
        </button>
      </div>

      <WsToolbar
        search={search}
        onSearch={setSearch}
        searchLabel={t("جست‌وجو در دیده‌بان‌ها…", "Search watches…")}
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
                {data.watches.length === 0
                  ? t("دیده‌بانی ندارید|No watches yet")
                  : t("دیده‌بانی با این شرایط نیست|No watches match")}
              </strong>
              <p>
                {t(
                  "دیده‌بان‌ها تغییرات فرصت‌های مرتبط با یک سازمان، رشته، کشور یا برنامه را دنبال می‌کنند.",
                  "Watches track opportunity changes for one organization, discipline, country or program.",
                )}
              </p>
            </div>
          ) : (
            <ul className="ws-list">
              {visible.map((watch) => {
                const targetId = String(
                  watch.organization ?? watch.discipline ?? watch.country ?? watch.program ?? "",
                );
                const href =
                  watch.watch_type === "organization"
                    ? `/${lang}/atlas/organizations`
                    : watch.watch_type === "country"
                      ? `/${lang}/atlas/countries`
                      : watch.watch_type === "discipline"
                        ? `/${lang}/atlas/disciplines`
                        : `/${lang}/atlas/programs`;
                return (
                  <li className="ws-row" key={watch.id}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">
                        {choiceLabel(WATCHLIST_TYPE_LABELS, watch.watch_type, en)}{" "}
                        {data.targetNames.get(targetId) ?? targetId}
                      </p>
                      <ul className="ws-row__meta">
                        <li>{formatDateDual(watch.created_at, lang)}</li>
                        <li>
                          <span className={`badge badge--${watch.notify ? "success" : "neutral"}`}>
                            {watch.notify ? t("با اعلان", "Notifying") : t("بی‌اعلان", "Silent")}
                          </span>
                        </li>
                        <li>
                          <a href={href}>{t("مشاهده در اطلس", "Open in atlas")}</a>
                        </li>
                      </ul>
                    </div>
                    <div className="ws-row__actions">
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={t("حذف دیده‌بان", "Delete watch")}
                        onClick={() => setDeleteTarget(watch)}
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
        title={t("دیده‌بان جدید", "New watch")}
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
            <span>{t("نوع دیده‌بان", "Watch type")}</span>
            <select
              value={form.watch_type}
              onChange={(event) => {
                const type = event.target.value as WatchlistType;
                setForm({ ...form, watch_type: type, target: "" });
                loadTargets(type);
              }}
            >
              {WATCHLIST_TYPES.map((value) => (
                <option key={value} value={value}>
                  {choiceLabel(WATCHLIST_TYPE_LABELS, value, en)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("هدف", "Target")}</span>
            <select
              value={form.target}
              onChange={(event) => setForm({ ...form, target: event.target.value })}
              required
            >
              <option value="">
                {targetsLoading
                  ? t("در حال دریافت…", "Loading…")
                  : t("انتخاب کنید", "Choose a target")}
              </option>
              {targets.map((target) => (
                <option key={target.id} value={String(target.id)}>
                  {target.label}
                </option>
              ))}
            </select>
          </label>
          <label className="ws-form-check">
            <input
              type="checkbox"
              checked={form.notify}
              onChange={(event) => setForm({ ...form, notify: event.target.checked })}
            />
            <span>{t("اعلان تغییرات فعال باشد", "Notify about changes")}</span>
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !form.target}>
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
        title={t("حذف دیده‌بان؟", "Delete this watch?")}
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
