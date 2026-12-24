"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { SavedConference } from "@/lib/workspace-types";
import { useWorkspaceData } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import { ConfirmDialog, FormFeedback, WsState } from "./ui";

/** R08: saved conferences from the real /me/saved-conferences/ API. */
export function SavedConferences({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(async () => {
    const list = await api.me.savedConferences.list({ page_size: 100 });
    return list.results;
  }, []);
  const [target, setTarget] = useState<SavedConference | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!target) return;
    setBusy(true);
    setError("");
    try {
      await api.me.savedConferences.remove(target.id);
      setTarget(null);
      refresh();
    } catch {
      setError(t("حذف همایش از ذخیره‌ها ممکن نشد.|Could not remove the conference from saved items."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ws-panel" aria-labelledby="saved-conferences-heading">
      <h2 className="ws-section-title" id="saved-conferences-heading">
        {t("همایش‌های ذخیره‌شده", "Saved conferences")}
      </h2>
      {error && <FormFeedback error={error} />}
      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(rows) =>
          rows.length === 0 ? (
            <p className="muted" role="status">
              {t(
                "همایشی ذخیره نکرده‌اید. از دکمه «ذخیره در میزکار» در صفحه هر همایش استفاده کنید.|You have not saved any conference. Use “Save to workspace” on a conference page.",
              )}
            </p>
          ) : (
            <ul className="ws-list">
              {rows.map((row) => {
                const title = en
                  ? row.conference_title_en || row.conference_title_fa || row.conference_title
                  : row.conference_title_fa || row.conference_title_en || row.conference_title;
                return (
                  <li className="ws-row" key={row.id}>
                    <div className="ws-row__main">
                      <p className="ws-row__title">
                        <Link href={`/${lang}/conferences/${row.conference}`}>
                          <bdi>{title}</bdi>
                        </Link>
                      </p>
                      <ul className="ws-row__meta">
                        <li>
                          {t("ذخیره در", "Saved")} {formatDateDual(row.saved_at ?? row.created_at, lang)}
                        </li>
                        {row.internal_deadline && (
                          <li>
                            {t("مهلت شخصی", "Personal deadline")}: {formatDateDual(row.internal_deadline, lang)}
                          </li>
                        )}
                        {row.personal_notes && <li>{row.personal_notes}</li>}
                      </ul>
                    </div>
                    <div className="ws-row__actions">
                      <Link className="outline sm" href={`/${lang}/conferences/${row.conference}`}>
                        {t("مشاهده همایش", "View conference")}
                      </Link>
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={t("حذف از ذخیره‌ها", "Remove from saved")}
                        onClick={() => setTarget(row)}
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
      <ConfirmDialog
        open={target !== null}
        title={t("حذف همایش از ذخیره‌ها؟", "Remove conference from saved?")}
        description={
          target
            ? t(
                `«${target.conference_title || t("این همایش", "this conference")}» از همایش‌های ذخیره‌شده حساب شما حذف می‌شود.`,
                `“${target.conference_title || "this conference"}” will be removed from your saved conferences.`,
              )
            : undefined
        }
        confirmLabel={t("حذف", "Remove")}
        cancelLabel={t("انصراف", "Cancel")}
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setTarget(null)}
      />
    </section>
  );
}
