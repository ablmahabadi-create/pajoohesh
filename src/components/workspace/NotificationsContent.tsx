"use client";

import { useMemo, useState } from "react";
import { CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import { ALERT_EVENT_LABELS, choiceLabel } from "./labels";
import { WsSelect, WsState, WsToolbar } from "./ui";

/**
 * R07 — notifications on the real /me/notifications/ API. The backend only
 * allows `read_at` updates plus a read-all action, so exactly those two
 * operations are offered: mark one read (or unread) and mark all read.
 */

export function NotificationsContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(
    async () => (await api.me.notifications.list({ page_size: WS_PAGE_MAX })).results,
    [],
  );
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const data = state.phase === "ready" ? state.data : null;
  const visible = useMemo(() => {
    if (!data) return [];
    return data.filter((notification) =>
      filter === "all" ? true : notification.read_at === null,
    );
  }, [data, filter]);

  const unreadCount = data?.filter((notification) => !notification.read_at).length ?? 0;

  async function toggleRead(id: string, currentlyRead: boolean) {
    setBusy(true);
    setError("");
    try {
      await api.me.notifications.update(id, {
        read_at: currentlyRead ? null : new Date().toISOString(),
      });
      refresh();
    } catch {
      setError(t("تغییر وضعیت اعلان ممکن نشد.|Could not update the notification."));
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    setError("");
    try {
      const result = await api.me.notificationsReadAll();
      setFeedback(
        t(
          `${result.updated.toLocaleString(en ? "en" : "fa-IR")} اعلان خوانده شد.`,
          `${result.updated.toLocaleString("en")} notification(s) marked read.`,
        ),
      );
      refresh();
    } catch {
      setError(t("خواندن همه اعلان‌ها ممکن نشد.|Could not mark all as read."));
    } finally {
      setBusy(false);
    }
  }

  const importanceTone = (importance: string) =>
    importance === "urgent"
      ? "danger"
      : importance === "high"
        ? "warning"
        : "neutral";

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button
          type="button"
          className="primary sm"
          onClick={markAllRead}
          disabled={busy || unreadCount === 0}
        >
          <CheckCheck size={15} aria-hidden="true" />
          {t("خواندن همه", "Mark all read")}
          {unreadCount > 0 && (
            <span className="ws-unread">{unreadCount.toLocaleString(en ? "en" : "fa-IR")}</span>
          )}
        </button>
      </div>

      <WsToolbar
        search={""}
        onSearch={() => undefined}
        searchLabel=""
      >
        <WsSelect
          label={t("فیلتر", "Filter")}
          value={filter}
          onChange={(value) => setFilter(value as "all" | "unread")}
          options={[
            { value: "all", label: t("همه اعلان‌ها", "All notifications") },
            { value: "unread", label: t("خوانده‌نشده", "Unread") },
          ]}
        />
      </WsToolbar>

      <div className="ws-toolbar" role="status">
        {feedback && <p className="form-success">{feedback}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) =>
          visible.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>
                {data.length === 0
                  ? t("اعلانی دریافت نشده|No notifications yet")
                  : t("اعلان خوانده‌نشده‌ای نیست|No unread notifications")}
              </strong>
              <p>
                {t(
                  "قوانین هشدار و دیده‌بان‌ها پس از وقوع تغییرات، اعلان می‌سازند.",
                  "Alert rules and watchlists create notifications when changes happen.",
                )}
              </p>
            </div>
          ) : (
            <ul className="ws-list">
              {visible.map((notification) => (
                <li
                  className={`ws-row${notification.read_at ? "" : " ws-row--unread"}`}
                  key={notification.id}
                >
                  <div className="ws-row__main">
                    <p className="ws-row__title">{notification.title}</p>
                    {notification.description && <p className="muted">{notification.description}</p>}
                    <ul className="ws-row__meta">
                      <li>{formatDateDual(notification.occurred_at, lang)}</li>
                      <li>{choiceLabel(ALERT_EVENT_LABELS, notification.event_type, en)}</li>
                      <li>
                        <span className={`badge badge--${importanceTone(notification.importance)}`}>
                          {choiceLabel(
                            {
                              low: "کم|Low",
                              normal: "معمولی|Normal",
                              high: "زیاد|High",
                              urgent: "فوری|Urgent",
                            },
                            notification.importance,
                            en,
                          )}
                        </span>
                      </li>
                      {notification.action_url && (
                        <li>
                          <a href={notification.action_url}>{t("مشاهده", "Open")}</a>
                        </li>
                      )}
                    </ul>
                  </div>
                  <div className="ws-row__actions">
                    <button
                      type="button"
                      className="outline sm"
                      disabled={busy}
                      onClick={() => toggleRead(notification.id, notification.read_at !== null)}
                    >
                      {notification.read_at ? t("نخوانده", "Mark unread") : t("خوانده شد", "Mark read")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      />
      {data && data.length >= WS_PAGE_MAX && (
        <p className="muted" role="note">
          {t(
            "فهرست به ۱۰۰ اعلان اخیر محدود شده است.",
            "The list is limited to the 100 most recent notifications.",
          )}
        </p>
      )}
    </div>
  );
}
