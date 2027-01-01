"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  GitCompare,
  Share2,
} from "lucide-react";
import { api, listResults } from "@/lib/api";
import { ensureAccessToken, readRefreshToken } from "@/lib/auth-session";
import { makeT } from "@/lib/discovery";

const EVENT = "pj-actions-change";

type WorkspaceSnapshot = {
  saved: string[];
  compared: string[];
  compareId: string | null;
};

const snapshot: WorkspaceSnapshot = { saved: [], compared: [], compareId: null };
let loadPromise: Promise<void> | null = null;

function updateSaved(list: string[]) {
  snapshot.saved = list;
}

function updateCompared(list: string[], compareId?: string | null) {
  snapshot.compared = list;
  if (compareId !== undefined) snapshot.compareId = compareId;
}

function publish() {
  window.dispatchEvent(
    new CustomEvent<WorkspaceSnapshot>(EVENT, {
      detail: {
        saved: [...snapshot.saved],
        compared: [...snapshot.compared],
        compareId: snapshot.compareId,
      },
    }),
  );
}

async function loadWorkspaceState(): Promise<void> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    if (!readRefreshToken()) return;
    const token = await ensureAccessToken();
    if (!token) return;
    try {
      const [savedRes, compareRes] = await Promise.all([
        api.me.savedOpportunities.list({ page_size: 100 }),
        api.me.comparisons.list({ page_size: 20 }),
      ]);
      snapshot.saved = listResults(savedRes)
        .map((record) => String(record.opportunity || ""))
        .filter(Boolean);
      const compare = listResults(compareRes)[0];
      if (compare) {
        snapshot.compareId = String(compare.id);
        snapshot.compared = Array.isArray(compare.opportunities)
          ? compare.opportunities.map(String)
          : [];
      }
      publish();
    } catch {
      // Signed-in state could not be read; actions still work on demand.
    }
  })();
  return loadPromise;
}

function errorMessage(error: unknown, en: boolean): string {
  const status = (error as { status?: number }).status;
  if (status === 401) {
    return en
      ? "Your session expired. Sign in again."
      : "نشست منقضی شده است؛ دوباره وارد شوید.";
  }
  if (status === 0) {
    return en ? "Could not reach the service." : "ارتباط با سامانه برقرار نشد.";
  }
  return en ? "The action could not be completed." : "انجام این عملیات ممکن نشد.";
}

/**
 * Secondary opportunity actions: save, compare, share and view details.
 * Save/compare call the real workspace APIs for signed-in users; signed-out
 * users are sent to the login page. Nothing is stored locally as fake state.
 */
export function OpportunityActions({
  lang,
  id,
  href,
  title,
  variant = "card",
}: {
  lang: string;
  id: string;
  href: string;
  title: string;
  variant?: "card" | "detail";
}) {
  const router = useRouter();
  const en = lang === "en";
  const t = makeT(en);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const [saved, setSaved] = useState(false);
  const [compared, setCompared] = useState(false);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");
  const [toastLink, setToastLink] = useState<string | null>(null);
  const signedIn = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return Boolean(sessionStorage.getItem("gitira-refresh"));
      } catch {
        return false;
      }
    },
    () => false,
  );

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<WorkspaceSnapshot>).detail;
      if (!detail) return;
      setSaved(detail.saved.includes(id));
      setCompared(detail.compared.includes(id));
    };
    window.addEventListener(EVENT, sync);
    void loadWorkspaceState();
    return () => window.removeEventListener(EVENT, sync);
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast("");
      setToastLink(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function notify(message: string, link: string | null = null) {
    setToast(message);
    setToastLink(link);
  }

  async function toggleSave() {
    if (!readRefreshToken()) {
      router.push(`/${lang}/login`);
      return;
    }
    setBusy("save");
    try {
      const token = await ensureAccessToken();
      if (!token) {
        notify(errorMessage({ status: 401 }, en));
        return;
      }
      const list = await api.me.savedOpportunities.list({ page_size: 100 });
      const existing = listResults(list).find(
        (record) => String(record.opportunity) === id,
      );
      if (existing) {
        await api.me.savedOpportunities.remove(existing.id);
        updateSaved(snapshot.saved.filter((item) => item !== id));
        setSaved(false);
        notify(t("از ذخیره‌ها حذف شد.|Removed from saved."));
      } else {
        await api.me.savedOpportunities.create({ opportunity: id });
        if (!snapshot.saved.includes(id)) updateSaved([...snapshot.saved, id]);
        setSaved(true);
        notify(
          t("به ذخیره‌ها افزوده شد.|Saved to your workspace."),
          `/${lang}/workspace/saved`,
        );
      }
      publish();
    } catch (error) {
      notify(errorMessage(error, en));
    } finally {
      setBusy("");
    }
  }

  async function toggleCompare() {
    if (!readRefreshToken()) {
      router.push(`/${lang}/login`);
      return;
    }
    setBusy("compare");
    try {
      const token = await ensureAccessToken();
      if (!token) {
        notify(errorMessage({ status: 401 }, en));
        return;
      }
      const list = await api.me.comparisons.list({ page_size: 20 });
      const compare = listResults(list)[0];
      const ids = compare && Array.isArray(compare.opportunities)
        ? compare.opportunities.map(String)
        : [];
      if (ids.includes(id)) {
        const next = ids.filter((item) => item !== id);
        if (compare) {
          await api.me.comparisons.update(compare.id, { opportunities: next });
        }
        updateCompared(next, compare ? String(compare.id) : null);
        setCompared(false);
        notify(t("از مقایسه حذف شد.|Removed from comparison."));
      } else if (ids.length >= 3) {
        notify(
          t(
            "مقایسه حداکثر سه فرصت را پشتیبانی می‌کند.|A comparison supports at most three opportunities.",
          ),
          `/${lang}/workspace/compare`,
        );
      } else {
        const next = [...ids, id];
        if (compare) {
          await api.me.comparisons.update(compare.id, { opportunities: next });
          updateCompared(next, String(compare.id));
        } else {
          const created = await api.me.comparisons.create({
            name: title.slice(0, 180),
            opportunities: next,
          });
          updateCompared(next, String(created.id));
        }
        setCompared(true);
        notify(
          t("به مقایسه افزوده شد.|Added to comparison."),
          `/${lang}/workspace/compare`,
        );
      }
      publish();
    } catch (error) {
      notify(errorMessage(error, en));
    } finally {
      setBusy("");
    }
  }

  async function share() {
    const url = `${window.location.origin}${href}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      notify(t("پیوند فرصت کپی شد.|Opportunity link copied."));
    } catch {
      notify(t("کپی پیوند در این مرورگر ممکن نشد.|Copying the link is not available in this browser."));
    }
  }

  const saveLabel = saved
    ? t("حذف از ذخیره‌ها", "Remove from saved")
    : signedIn
      ? t("ذخیره فرصت", "Save opportunity")
      : t("ذخیره فرصت (نیاز به ورود)", "Save opportunity (sign-in required)");
  const compareLabel = compared
    ? t("حذف از مقایسه", "Remove from comparison")
    : signedIn
      ? t("افزودن به مقایسه", "Add to comparison")
      : t("افزودن به مقایسه (نیاز به ورود)", "Add to comparison (sign-in required)");
  const shareLabel = t("اشتراک‌گذاری پیوند", "Share link");

  const toastNode = toast ? (
    <span className="action-toast" role="status" aria-live="polite">
      {toast}
      {toastLink && (
        <Link href={toastLink}>{t("مشاهده", "Open")}</Link>
      )}
    </span>
  ) : null;

  if (variant === "detail") {
    return (
      <div className="detail-actions">
        <button
          type="button"
          className="outline"
          onClick={toggleSave}
          disabled={busy === "save"}
          aria-pressed={saved}
          data-tip={saveLabel}
        >
          {saved ? <BookmarkCheck size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}
          {saveLabel}
        </button>
        <button
          type="button"
          className="outline"
          onClick={toggleCompare}
          disabled={busy === "compare"}
          aria-pressed={compared}
          data-tip={compareLabel}
        >
          <GitCompare size={17} aria-hidden="true" />
          {compareLabel}
        </button>
        <button type="button" className="outline" onClick={share} data-tip={shareLabel}>
          <Share2 size={17} aria-hidden="true" />
          {shareLabel}
        </button>
        {toastNode}
      </div>
    );
  }

  return (
    <div className="opp-actions">
      <button
        type="button"
        className="icon-action"
        onClick={toggleSave}
        disabled={busy === "save"}
        aria-label={saveLabel}
        aria-pressed={saved}
        data-tip={saveLabel}
      >
        {saved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}
      </button>
      <button
        type="button"
        className="icon-action"
        onClick={toggleCompare}
        disabled={busy === "compare"}
        aria-label={compareLabel}
        aria-pressed={compared}
        data-tip={compareLabel}
      >
        <GitCompare size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="icon-action"
        onClick={share}
        aria-label={shareLabel}
        data-tip={shareLabel}
      >
        <Share2 size={18} aria-hidden="true" />
      </button>
      <Link
        className="outline sm opp-actions__details"
        href={href}
        data-detail-link
        data-tip={t("مشاهده جزئیات", "View details")}
      >
        {t("جزئیات", "Details")}
        <Arrow size={15} aria-hidden="true" />
      </Link>
      {toastNode}
    </div>
  );
}
