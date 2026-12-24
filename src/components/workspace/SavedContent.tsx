"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { api, localizeTitle } from "@/lib/api";
import type { OpportunityDetail } from "@/lib/api";
import type { Folder, PersonalStatus, SavedOpportunity } from "@/lib/workspace-types";
import {
  PERSONAL_STATUSES,
} from "@/lib/workspace-types";
import {
  fetchOpportunityDetails,
  tehranDayKey,
  useWorkspaceData,
  WS_PAGE_MAX,
} from "@/lib/workspace-client";
import { formatDateDual, tehranToday } from "@/lib/format";
import { deadlineInfo, makeT } from "@/lib/discovery";
import { PERSONAL_STATUS_LABELS, choiceLabel } from "./labels";
import { SavedConferences } from "./SavedConferences";
import {
  ConfirmDialog,
  FormFeedback,
  WsPagination,
  WsSelect,
  WsState,
  WsToolbar,
  useDebounced,
} from "./ui";

/**
 * R07 — saved opportunities management. Real list from /me/saved-opportunities/
 * enriched with opportunity details (deadline, funding, expiry); personal
 * status, personal deadline, folder assignment and removal all go through the
 * real API with confirm dialogs and honest error feedback.
 */

const PAGE_SIZE = 12;

type SortKey = "newest" | "oldest" | "title" | "status";
type FilterKey = "all" | "active" | "expired";

type SavedData = {
  items: SavedOpportunity[];
  count: number;
  details: Map<string, OpportunityDetail>;
  detailsFailed: boolean;
};

async function loadSaved(
  signal: AbortSignal,
  page: number,
): Promise<SavedData> {
  const list = await api.me.savedOpportunities.list({
    page,
    page_size: PAGE_SIZE,
  });
  const items = list.results;
  let details = new Map<string, OpportunityDetail>();
  let detailsFailed = false;
  if (items.length > 0) {
    try {
      details = await fetchOpportunityDetails(
        items.map((item) => item.opportunity),
        signal,
      );
    } catch (error) {
      if ((error as { name?: string }).name === "AbortError") throw error;
      detailsFailed = true;
    }
  }
  return { items, count: list.count, details, detailsFailed };
}

export function SavedContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const fmt = (value: number) => value.toLocaleString(en ? "en" : "fa-IR");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [sort, setSort] = useState<SortKey>("newest");
  const [statusFilter, setStatusFilter] = useState<"all" | PersonalStatus>("all");
  const [expiryFilter, setExpiryFilter] = useState<FilterKey>("all");

  const { state, refresh, reloading } = useWorkspaceData(
    (signal) => loadSaved(signal, page),
    [page],
  );

  // Folders for the "add to folder" action.
  const [folders, setFolders] = useState<Folder[]>([]);
  const [foldersLoaded, setFoldersLoaded] = useState(false);
  const [folderError, setFolderError] = useState("");
  const [folderNote, setFolderNote] = useState("");
  const [folderBusyId, setFolderBusyId] = useState<number | null>(null);
  const [removeTarget, setRemoveTarget] = useState<SavedOpportunity | null>(null);
  const [removing, setRemoving] = useState(false);
  const [rowError, setRowError] = useState("");
  const [statusBusyId, setStatusBusyId] = useState<number | null>(null);
  const [deadlineBusyId, setDeadlineBusyId] = useState<number | null>(null);

  const folderCount = useMemo(() => folders.length, [folders]);

  function ensureFolders() {
    if (foldersLoaded) return;
    api.me.folders
      .list({ page_size: WS_PAGE_MAX })
      .then((list) => {
        setFolders(list.results);
        setFoldersLoaded(true);
      })
      .catch(() => setFoldersLoaded(true));
  }

  const today = tehranToday();

  function isExpired(saved: SavedOpportunity, details: Map<string, OpportunityDetail>): boolean {
    const detail = details.get(saved.opportunity);
    const platformDeadline = detail?.next_deadline ?? null;
    const internal = saved.internal_deadline;
    const reference = platformDeadline ?? internal;
    if (!reference) return false;
    return tehranDayKey(reference) < today;
  }

  const visible = useMemo(() => {
    const { phase } = state;
    if (phase !== "ready") return [];
    const data = state.data;
    const query = debouncedSearch.trim().toLowerCase();
    let items = data.items.filter((saved) => {
      const title = (
        data.details.get(saved.opportunity)
          ? localizeTitle(data.details.get(saved.opportunity)!, lang)
          : saved.opportunity_title
      ).toLowerCase();
      if (query && !title.includes(query)) return false;
      if (statusFilter !== "all" && saved.personal_status !== statusFilter) return false;
      if (expiryFilter === "expired" && !isExpired(saved, data.details)) return false;
      if (expiryFilter === "active" && isExpired(saved, data.details)) return false;
      return true;
    });
    const statusIndex = (value: PersonalStatus) =>
      PERSONAL_STATUSES.indexOf(value);
    const titleOf = (saved: SavedOpportunity) => {
      const detail = data.details.get(saved.opportunity);
      return (detail ? localizeTitle(detail, lang) : saved.opportunity_title).toLowerCase();
    };
    items = [...items].sort((a, b) => {
      switch (sort) {
        case "oldest":
          return Date.parse(a.saved_at ?? a.created_at) - Date.parse(b.saved_at ?? b.created_at);
        case "title":
          return titleOf(a).localeCompare(titleOf(b));
        case "status":
          return statusIndex(a.personal_status) - statusIndex(b.personal_status);
        default:
          return Date.parse(b.saved_at ?? b.created_at) - Date.parse(a.saved_at ?? a.created_at);
      }
    });
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, debouncedSearch, sort, statusFilter, expiryFilter, lang]);

  async function changeStatus(saved: SavedOpportunity, value: PersonalStatus) {
    setRowError("");
    setStatusBusyId(saved.id);
    try {
      await api.me.savedOpportunities.update(saved.id, { personal_status: value });
      refresh();
    } catch (error) {
      setRowError(
        (error as { status?: number }).status === 401
          ? t("نشست منقضی شده؛ دوباره وارد شوید.|Session expired; sign in again.")
          : t("تغییر وضعیت ممکن نشد.|Could not change the status."),
      );
    } finally {
      setStatusBusyId(null);
    }
  }

  async function changeDeadline(saved: SavedOpportunity, value: string) {
    setRowError("");
    setDeadlineBusyId(saved.id);
    try {
      const iso = value ? new Date(value).toISOString() : null;
      await api.me.savedOpportunities.update(saved.id, { internal_deadline: iso });
      refresh();
    } catch {
      setRowError(t("ثبت مهلت شخصی ممکن نشد.|Could not set the personal deadline."));
    } finally {
      setDeadlineBusyId(null);
    }
  }

  async function removeFromSaved() {
    if (!removeTarget) return;
    setRemoving(true);
    setRowError("");
    try {
      await api.me.savedOpportunities.remove(removeTarget.id);
      setRemoveTarget(null);
      refresh();
    } catch {
      setRowError(t("حذف از ذخیره‌ها ممکن نشد.|Could not remove this item."));
    } finally {
      setRemoving(false);
    }
  }

  async function addToFolder(saved: SavedOpportunity, folderId: string) {
    if (!folderId) return;
    setFolderError("");
    setFolderNote("");
    setFolderBusyId(saved.id);
    try {
      await api.me.folderItems.create({
        folder: folderId,
        opportunity: saved.opportunity,
      });
      const folder = folders.find((item) => item.id === folderId);
      setFolderNote(
        t(`به پوشه «${folder?.name ?? ""}» افزوده شد.|Added to “${folder?.name ?? ""}”.`),
      );
    } catch (error) {
      const status = (error as { status?: number }).status;
      setFolderError(
        status === 400
          ? t("این فرصت قبلاً در این پوشه هست.|This opportunity is already in that folder.")
          : t("افزودن به پوشه ممکن نشد.|Could not add to the folder."),
      );
    } finally {
      setFolderBusyId(null);
    }
  }

  return (
    <div className="ws-content">
      <WsToolbar
        search={search}
        onSearch={(value) => {
          setSearch(value);
          setFolderNote("");
          setFolderError("");
        }}
        searchLabel={t("جست‌وجو در ذخیره‌ها…", "Search saved items…")}
      >
        <WsSelect
          label={t("ترتیب", "Sort")}
          value={sort}
          onChange={(value) => setSort(value as SortKey)}
          options={[
            { value: "newest", label: t("جدیدترین ذخیره", "Newest saved") },
            { value: "oldest", label: t("قدیمی‌ترین ذخیره", "Oldest saved") },
            { value: "title", label: t("عنوان (الفبا)", "Title (A–Z)") },
            { value: "status", label: t("وضعیت شخصی", "Personal status") },
          ]}
        />
        <WsSelect
          label={t("وضعیت", "Status")}
          value={statusFilter}
          onChange={(value) => setStatusFilter(value as "all" | PersonalStatus)}
          options={[
            { value: "all", label: t("همه وضعیت‌ها", "All statuses") },
            ...PERSONAL_STATUSES.map((value) => ({
              value,
              label: choiceLabel(PERSONAL_STATUS_LABELS, value, en),
            })),
          ]}
        />
        <WsSelect
          label={t("مهلت", "Expiry")}
          value={expiryFilter}
          onChange={(value) => setExpiryFilter(value as FilterKey)}
          options={[
            { value: "all", label: t("همه", "All") },
            { value: "active", label: t("فعال", "Active") },
            { value: "expired", label: t("منقضی", "Expired") },
          ]}
        />
      </WsToolbar>

      {reloading && <p className="muted" role="status">{t("به‌روزرسانی…", "Refreshing…")}</p>}
      <FormFeedback error={rowError || folderError} message={folderNote} />

      <WsState
        en={en}
        state={state}
        onRetry={() => {
          setPage(1);
          refresh();
        }}
        empty={(data) =>
          data.items.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>{t("ذخیره‌ای وجود ندارد|No saved items")}</strong>
              <p>
                {t(
                  "از دکمه ذخیره در صفحه فرصت‌ها استفاده کنید تا این‌جا بیایند.",
                  "Use the save button on opportunity pages to collect them here.",
                )}
              </p>
              <div className="actions">
                <Link className="outline" href={`/${lang}/opportunities`}>
                  {t("مرور فرصت‌ها|Browse opportunities")}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <ul className="ws-list">
                {visible.map((saved) => {
                  const detail = data.details.get(saved.opportunity);
                  const title = detail
                    ? localizeTitle(detail, lang)
                    : saved.opportunity_title || t("بدون عنوان|Untitled");
                  const info = deadlineInfo(
                    detail?.next_deadline ?? saved.internal_deadline,
                    today,
                    lang,
                  );
                  const expired = isExpired(saved, data.details);
                  return (
                    <li className="ws-row" key={saved.id}>
                      <div className="ws-row__main">
                        <p className="ws-row__title">
                          <a href={`/${lang}/opportunities/${saved.opportunity}`}>
                            <bdi>{title}</bdi>
                          </a>
                        </p>
                        <ul className="ws-row__meta">
                          <li>
                            {t("ذخیره در", "Saved")} {formatDateDual(saved.saved_at ?? saved.created_at, lang)}
                          </li>
                          {(detail?.next_deadline || saved.internal_deadline) && (
                            <li>
                              {detail?.next_deadline
                                ? t("مهلت فرصت", "Opportunity deadline")
                                : t("مهلت شخصی", "Personal deadline")}
                              : {formatDateDual(detail?.next_deadline ?? saved.internal_deadline, lang)}
                            </li>
                          )}
                          {info.label && (
                            <li>
                              <span className={`deadline-tag is-${info.tone}`}>{info.label}</span>
                            </li>
                          )}
                          {expired && (
                            <li className="ws-expired">
                              <span className="badge badge--danger">{t("منقضی", "Expired")}</span>
                            </li>
                          )}
                          {saved.next_action && <li>{t("گام بعدی", "Next")}: {saved.next_action}</li>}
                        </ul>
                      </div>
                      <div className="ws-row__actions">
                        <label className="ws-select">
                          <span className="sr-only">{t("وضعیت شخصی", "Personal status")}</span>
                          <select
                            value={saved.personal_status}
                            onChange={(event) =>
                              changeStatus(saved, event.target.value as PersonalStatus)
                            }
                            disabled={statusBusyId === saved.id}
                          >
                            {PERSONAL_STATUSES.map((value) => (
                              <option key={value} value={value}>
                                {choiceLabel(PERSONAL_STATUS_LABELS, value, en)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="ws-select">
                          <span className="sr-only">{t("مهلت شخصی", "Personal deadline")}</span>
                          <input
                            type="datetime-local"
                            defaultValue={
                              saved.internal_deadline
                                ? saved.internal_deadline.slice(0, 16)
                                : ""
                            }
                            onChange={(event) => changeDeadline(saved, event.target.value)}
                            disabled={deadlineBusyId === saved.id}
                            title={t("مهلت شخصی (خالی = حذف)", "Personal deadline (empty = clear)")}
                          />
                        </label>
                        <label className="ws-select">
                          <span className="sr-only">{t("افزودن به پوشه", "Add to folder")}</span>
                          <select
                            value=""
                            onFocus={ensureFolders}
                            onChange={(event) => addToFolder(saved, event.target.value)}
                            disabled={folderBusyId === saved.id}
                          >
                            <option value="">
                              {folderCount === 0 && foldersLoaded
                                ? t("پوشه‌ای نیست", "No folders")
                                : t("افزودن به پوشه…", "Add to folder…")}
                            </option>
                            {folders.map((folder) => (
                              <option key={folder.id} value={folder.id}>
                                {folder.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="icon-action"
                          onClick={() => setRemoveTarget(saved)}
                          aria-label={t("حذف از ذخیره‌ها", "Remove from saved")}
                          data-tip={t("حذف", "Remove")}
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <WsPagination
                en={en}
                page={page}
                pages={Math.max(1, Math.ceil(data.count / PAGE_SIZE))}
                count={data.count}
                onPage={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0 });
                }}
              />
              {data.detailsFailed && (
                <p className="muted" role="status">
                  {t(
                    "جزئیات برخی فرصت‌ها (مهلت و مبلغ) اکنون دریافت نشد؛ با تلاش دوباره کامل می‌شود.",
                    "Some opportunity details (deadline, funding) could not load; retrying completes them.",
                  )}
                </p>
              )}
              <p className="muted">
                {fmt(data.count)} {t("مورد ذخیره‌شده در حساب شما", "items saved in your account")}
              </p>
            </>
          )
        }
      />

      <SavedConferences lang={lang} />

      <ConfirmDialog
        open={removeTarget !== null}
        title={t("حذف از ذخیره‌ها؟", "Remove from saved?")}
        description={
          removeTarget
            ? t(
                `«${removeTarget.opportunity_title || t("این فرصت", "this opportunity")}» از ذخیره‌های حساب شما حذف می‌شود.`,
                `“${removeTarget.opportunity_title || "this opportunity"}” will be removed from your saved items.`,
              )
            : undefined
        }
        confirmLabel={t("حذف", "Remove")}
        cancelLabel={t("انصراف", "Cancel")}
        danger
        busy={removing}
        onConfirm={removeFromSaved}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
