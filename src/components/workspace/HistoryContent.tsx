"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { SearchHistoryEntry } from "@/lib/workspace-types";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import {
  ConfirmDialog,
  FormFeedback,
  WsPagination,
  WsState,
} from "./ui";

/**
 * R07 — activity history from the real /me/history/ (search history). The
 * backend exposes list + clear-all only, so those are the exact actions
 * offered; each row re-runs its query on the real search page.
 */

const PAGE_SIZE = 20;

export function HistoryContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(
    async (signal) => {
      const list = await api.me.history.list({ page_size: WS_PAGE_MAX });
      return list;
    },
    [],
  );
  const [page, setPage] = useState(1);
  const [clearOpen, setClearOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const data = state.phase === "ready" ? state.data : null;
  const entries = useMemo(() => data?.results ?? [], [data]);

  const visible = useMemo(
    () => entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [entries, page],
  );

  async function clearHistory() {
    setBusy(true);
    setError("");
    try {
      const result = await api.me.clearHistory();
      setFeedback(
        t(
          `${result.deleted.toLocaleString(en ? "en" : "fa-IR")} رکورد تاریخچه حذف شد.`,
          `${result.deleted.toLocaleString("en")} history record(s) deleted.`,
        ),
      );
      setClearOpen(false);
      setPage(1);
      refresh();
    } catch {
      setError(t("پاک‌کردن تاریخچه ممکن نشد.|Could not clear the history."));
    } finally {
      setBusy(false);
    }
  }

  function rerun(entry: SearchHistoryEntry): string {
    const params = new URLSearchParams();
    if (entry.query) params.append("q", entry.query);
    if (entry.collection_type) params.append("collection_type", entry.collection_type);
    return `/${lang}/search?${params.toString()}`;
  }

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button
          type="button"
          className="outline sm"
          onClick={() => setClearOpen(true)}
          disabled={busy || entries.length === 0}
        >
          <Trash2 size={15} aria-hidden="true" />
          {t("پاک‌کردن کل تاریخچه", "Clear all history")}
        </button>
      </div>

      <FormFeedback error={error} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) =>
          data.results.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>{t("تاریخچه‌ای ثبت نشده|No history yet")}</strong>
              <p>
                {t(
                  "جست‌وجوهایی که در صفحه جست‌وجو انجام می‌دهید این‌جا ثبت می‌شوند.",
                  "Searches you run on the search page are recorded here.",
                )}
              </p>
            </div>
          ) : (
            <>
              <ul className="ws-list">
                {visible.map((entry) => (
                  <li className="ws-row" key={entry.id}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">
                        <a href={rerun(entry)}>
                          <bdi>{entry.query || t("بدون عبارت", "Empty query")}</bdi>
                        </a>
                      </p>
                      <ul className="ws-row__meta">
                        <li>{formatDateDual(entry.searched_at, lang)}</li>
                        <li>
                          {entry.result_count.toLocaleString(en ? "en" : "fa-IR")}{" "}
                          {t("نتیجه", "results")}
                        </li>
                        {entry.collection_type && <li>{entry.collection_type}</li>}
                      </ul>
                    </div>
                    <div className="ws-row__actions">
                      <a className="outline sm" href={rerun(entry)}>
                        {t("اجرا", "Run")}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
              <WsPagination
                en={en}
                page={page}
                pages={Math.max(1, Math.ceil(data.results.length / PAGE_SIZE))}
                count={data.results.length}
                onPage={setPage}
              />
              {data.results.length >= WS_PAGE_MAX && (
                <p className="muted" role="note">
                  {t(
                    "تاریخچه به ۱۰۰ جست‌وجوی اخیر محدود شده است.",
                    "History is limited to the 100 most recent searches.",
                  )}
                </p>
              )}
            </>
          )
        }
      />

      <ConfirmDialog
        open={clearOpen}
        title={t("پاک‌کردن کل تاریخچه؟", "Clear all history?")}
        description={t(
          "همه رکوردهای جست‌وجوی شما حذف می‌شود و برگشت‌پذیر نیست.",
          "All of your search history records are deleted; this cannot be undone.",
        )}
        confirmLabel={t("پاک‌کردن", "Clear")}
        cancelLabel={t("انصراف", "Cancel")}
        danger
        busy={busy}
        onConfirm={clearHistory}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
}
