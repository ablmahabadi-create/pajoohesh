"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { api, localizeTitle } from "@/lib/api";
import type { OpportunityDetail } from "@/lib/api";
import type { Comparison, SavedOpportunity } from "@/lib/workspace-types";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatAmount, formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import { FormDialog, FormFeedback, WsState } from "./ui";

/**
 * R07 — opportunity comparison on the real /me/comparisons/ state (max three
 * opportunities, enforced by the backend). Attribute rows highlight where the
 * opportunities differ. Amounts are never numerically compared across
 * currencies: when the compared opportunities use different currencies the
 * table keeps each currency separate and shows an explicit warning instead of
 * a misleading mixed-number column.
 */

type CompareData = {
  comparison: Comparison | null;
  details: Map<string, OpportunityDetail>;
  missing: string[];
};

async function loadCompare(signal: AbortSignal): Promise<CompareData> {
  const list = await api.me.comparisons.list({ page_size: WS_PAGE_MAX });
  const comparison = list.results[0] ?? null;
  const details = new Map<string, OpportunityDetail>();
  const missing: string[] = [];
  if (comparison) {
    const ids = comparison.opportunities.map(String).slice(0, 3);
    const settled = await Promise.allSettled(
      ids.map((id) => api.opportunities.detail(id)),
    );
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    settled.forEach((result, index) => {
      if (result.status === "fulfilled") details.set(ids[index], result.value);
      else missing.push(ids[index]);
    });
  }
  return { comparison, details, missing };
}

export function CompareContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadCompare, []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savedList, setSavedList] = useState<SavedOpportunity[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  function openPicker() {
    setPickerOpen(true);
    setError("");
    if (savedList.length === 0) {
      api.me.savedOpportunities
        .list({ page_size: WS_PAGE_MAX })
        .then((list) => setSavedList(list.results))
        .catch(() => setSavedList([]));
    }
  }

  async function updateOpportunities(comparison: Comparison, ids: string[]) {
    setBusy(true);
    setError("");
    try {
      if (ids.length === 0) {
        await api.me.comparisons.remove(comparison.id);
        setFeedback(t("مقایسه خالی شد و حذف شد.|The empty comparison was removed."));
      } else {
        await api.me.comparisons.update(comparison.id, { opportunities: ids });
        setFeedback(t("مقایسه به‌روزرسانی شد.|Comparison updated."));
      }
      setPickerOpen(false);
      refresh();
    } catch (err) {
      const status = (err as { status?: number }).status;
      setError(
        status === 400
          ? t("مقایسه حداکثر سه فرصت دارد.|A comparison supports at most three opportunities.")
          : t("به‌روزرسانی مقایسه ممکن نشد.|Could not update the comparison."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button type="button" className="primary sm" onClick={openPicker}>
          <Plus size={15} aria-hidden="true" />
          {t("افزودن از ذخیره‌ها", "Add from saved")}
        </button>
      </div>
      <FormFeedback error={error} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) => {
          const ids = data.comparison
            ? data.comparison.opportunities.map(String).filter((id) => data.details.has(id))
            : [];
          const columns = ids.map((id) => data.details.get(id)!);
          if (columns.length === 0) {
            return (
              <div className="notice empty" role="status">
                <strong>{t("فرصتی برای مقایسه نیست|Nothing to compare")}</strong>
                <p>
                  {t(
                    "از صفحه فرصت‌ها با دکمه «افزودن به مقایسه» یا از ذخیره‌ها این‌جا شروع کنید (حداکثر سه فرصت).",
                    "Use “Add to comparison” on opportunity pages — or add from saved here (up to three).",
                  )}
                </p>
              </div>
            );
          }

          const currencies = [
            ...new Set(
              columns
                .map((item) => (item.currency || "").toUpperCase())
                .filter(Boolean),
            ),
          ];
          const mixedCurrency = currencies.length > 1;
          const hasAmount = columns.some(
            (item) =>
              item.minimum_amount || item.maximum_amount || item.fixed_amount,
          );

          const rows: Array<{ label: string; render: (item: OpportunityDetail) => React.ReactNode; differs: boolean }> = [
            {
              label: t("مهلت", "Deadline"),
              differs: new Set(columns.map((item) => item.next_deadline ?? "")).size > 1,
              render: (item) =>
                item.next_deadline ? formatDateDual(item.next_deadline, lang) : t("ثبت نشده", "Not recorded"),
            },
            {
              label: t("وضعیت", "Status"),
              differs: new Set(
                columns.map((item) => item.derived_acceptance_status || item.acceptance_status || ""),
              ).size > 1,
              render: (item) => item.derived_acceptance_status || item.acceptance_status || "—",
            },
            {
              label: t("نوع فرصت", "Opportunity type"),
              differs: new Set(columns.map((item) => item.opportunity_type ?? "")).size > 1,
              render: (item) => item.opportunity_type ?? "—",
            },
            {
              label: t("مبلغ حمایت", "Funding"),
              differs:
                hasAmount &&
                new Set(
                  columns.map((item) =>
                    mixedCurrency
                      ? `${(item.currency || "").toUpperCase()}|${item.minimum_amount ?? ""}|${item.maximum_amount ?? ""}|${item.fixed_amount ?? ""}`
                      : `${item.minimum_amount ?? ""}|${item.maximum_amount ?? ""}|${item.fixed_amount ?? ""}`,
                  ),
                ).size > 1,
              render: (item) => {
                const amount = formatAmount(
                  lang,
                  item.currency,
                  item.minimum_amount,
                  item.maximum_amount,
                  item.fixed_amount,
                );
                if (!amount) return t("اعلام نشده", "Not stated");
                return (
                  <bdi>
                    {amount}
                    {mixedCurrency && item.currency
                      ? ` (${(item.currency || "").toUpperCase()})`
                      : ""}
                  </bdi>
                );
              },
            },
            {
              label: t("کشورها", "Countries"),
              differs: new Set(
                columns.map((item) =>
                  (item.country_names ?? [])
                    .map((country) => (en ? country.name_en : country.name_fa))
                    .sort()
                    .join("، "),
                ),
              ).size > 1,
              render: (item) =>
                (item.country_names ?? [])
                  .slice(0, 4)
                  .map((country) => (en ? country.name_en : country.name_fa))
                  .join(en ? ", " : "، ") || "—",
            },
            {
              label: t("حوزه‌های علمی", "Disciplines"),
              differs: new Set(
                columns.map((item) =>
                  (item.discipline_names ?? [])
                    .map((discipline) => (en ? discipline.name_en : discipline.name_fa))
                    .sort()
                    .join("، "),
                ),
              ).size > 1,
              render: (item) =>
                (item.discipline_names ?? [])
                  .slice(0, 4)
                  .map((discipline) => (en ? discipline.name_en : discipline.name_fa))
                  .join(en ? ", " : "، ") || "—",
            },
            {
              label: t("سازمان‌ها", "Organizations"),
              differs: new Set(
                columns.map((item) =>
                  (item.organization_names ?? []).map((org) => (en ? org.name : org.name_fa || org.name)).sort().join("، "),
                ),
              ).size > 1,
              render: (item) =>
                (item.organization_names ?? [])
                  .slice(0, 4)
                  .map((org) => (en ? org.name : org.name_fa || org.name))
                  .join(en ? ", " : "، ") || "—",
            },
            {
              label: t("حوزه اصلی", "Main discipline"),
              differs: false,
              render: (item) => item.program_name || "—",
            },
          ];

          return (
            <>
              {mixedCurrency && hasAmount && (
                <p className="ws-currency-note" role="note">
                  {t(
                    "فرصت‌های مقایسه‌شده ارزهای متفاوتی دارند؛ مبالغ با ارز هر فرصت جدا نشان داده می‌شوند و عددی با هم مقایسه نکنید.",
                    "The compared opportunities use different currencies; amounts are shown per currency and must not be compared numerically.",
                  )}
                </p>
              )}
              <div className="ws-table-wrap">
                <table className="ws-table">
                  <caption className="sr-only">
                    {t("مقایسه فرصت‌های ذخیره‌شده", "Saved opportunity comparison")}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{t("ویژگی", "Attribute")}</th>
                      {columns.map((item) => (
                        <th scope="col" key={item.id}>
                          <Link href={`/${lang}/opportunities/${item.id}/${item.slug || "detail"}`}>
                            <bdi>{localizeTitle(item, lang)}</bdi>
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        {columns.map((item) => (
                          <td key={item.id} className={row.differs ? "is-diff" : undefined}>
                            {row.render(item)}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <th scope="row">{t("حذف از مقایسه", "Remove")}</th>
                      {columns.map((item) => (
                        <td key={item.id}>
                          <button
                            type="button"
                            className="outline sm"
                            disabled={busy || !data.comparison}
                            onClick={() => {
                              if (!data.comparison) return;
                              const next = data.comparison.opportunities
                                .map(String)
                                .filter((id) => id !== item.id);
                              void updateOpportunities(data.comparison, next);
                            }}
                          >
                            <X size={14} aria-hidden="true" />
                            {t("حذف", "Remove")}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              {data.missing.length > 0 && (
                <p className="muted" role="status">
                  {t(
                    "جزئیات برخی فرصت‌های مقایسه دریافت نشد؛ ممکن است حذف شده باشند.",
                    "Some compared opportunities could not load; they may have been removed.",
                  )}
                </p>
              )}
              <p className="muted">
                {t(
                  "سلول‌های تیره‌تر نشان‌دهنده تفاوت میان فرصت‌ها هستند.",
                  "Highlighted cells mark differences between the opportunities.",
                )}
              </p>
            </>
          );
        }}
      />

      <FormDialog
        open={pickerOpen}
        title={t("افزودن از ذخیره‌ها به مقایسه", "Add from saved to comparison")}
        onClose={() => {
          setPickerOpen(false);
          setError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            const comparison = state.phase === "ready" ? state.data.comparison : null;
            const select = event.currentTarget.elements.namedItem("opportunity") as HTMLSelectElement;
            if (!select.value) return;
            const ids = comparison
              ? [...new Set([...comparison.opportunities.map(String), select.value])].slice(0, 3)
              : [select.value];
            if (comparison) {
              void updateOpportunities(comparison, ids);
            } else {
              setBusy(true);
              api.me.comparisons
                .create({ opportunities: ids, name: "" })
                .then(() => {
                  setFeedback(t("مقایسه ساخته شد.|Comparison created."));
                  setPickerOpen(false);
                  refresh();
                })
                .catch(() =>
                  setError(t("ساخت مقایسه ممکن نشد.|Could not create the comparison.")),
                )
                .finally(() => setBusy(false));
            }
          }}
        >
          <label>
            <span>{t("فرصت ذخیره‌شده", "Saved opportunity")}</span>
            <select name="opportunity" required>
              {savedList.length === 0 && (
                <option value="">{t("فرصت ذخیره‌شده‌ای نیست", "No saved opportunities")}</option>
              )}
              {savedList.map((saved) => (
                <option key={saved.id} value={saved.opportunity}>
                  {saved.opportunity_title || saved.opportunity}
                </option>
              ))}
            </select>
          </label>
          <FormFeedback error={error} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || savedList.length === 0}>
              {busy ? "…" : t("افزودن", "Add")}
            </button>
            <button type="button" className="outline" onClick={() => setPickerOpen(false)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>
    </div>
  );
}
