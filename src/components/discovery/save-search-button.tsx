"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookmarkPlus, Check } from "lucide-react";
import { api } from "@/lib/api";
import { ensureAccessToken, readRefreshToken } from "@/lib/auth-session";
import { toPlainFilters, type DiscoveryQuery } from "@/lib/search-params";
import { makeT } from "@/lib/discovery";

/**
 * Saves the current query and filters to the signed-in user's workspace
 * (POST /me/saved-searches/). Signed-out users are sent to the login page.
 */
export function SaveSearchButton({
  lang,
  query,
  en,
}: {
  lang: string;
  query: DiscoveryQuery;
  en: boolean;
}) {
  const router = useRouter();
  const t = makeT(en);
  const [status, setStatus] = useState<"idle" | "loading" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  async function save() {
    if (!readRefreshToken()) {
      router.push(`/${lang}/login`);
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      const token = await ensureAccessToken();
      if (!token) {
        setStatus("error");
        setMessage(t("نشست منقضی شده است؛ دوباره وارد شوید.|Your session expired. Sign in again."));
        return;
      }
      const filters = toPlainFilters(query);
      const name =
        query.q.trim() ||
        (en ? "Filtered research opportunities" : "جست‌وجوی فیلترشده فرصت‌ها");
      await api.me.savedSearches.create({
        name: name.slice(0, 200),
        description: "",
        query: query.q.trim().slice(0, 500),
        filters,
        collection_type: query.collection,
        sorting: query.ordering,
        language: lang,
      });
      setStatus("saved");
      setMessage(t("جست‌وجو در میزکار ذخیره شد.|Search saved to your workspace."));
    } catch (error) {
      setStatus("error");
      const statusCode = (error as { status?: number }).status;
      setMessage(
        statusCode === 401
          ? t("برای ذخیره جست‌وجو دوباره وارد شوید.|Sign in again to save this search.")
          : statusCode === 0
            ? t("ارتباط با سامانه برقرار نشد.|Could not reach the service.")
            : t("ذخیره جست‌وجو ممکن نشد.|Could not save this search."),
      );
    }
  }

  return (
    <span className="save-search">
      <button
        type="button"
        className="outline sm"
        onClick={save}
        disabled={status === "loading"}
        aria-describedby="save-search-status"
      >
        {status === "saved" ? <Check size={15} aria-hidden="true" /> : <BookmarkPlus size={15} aria-hidden="true" />}
        {status === "loading"
          ? t("در حال ذخیره…", "Saving…")
          : status === "saved"
            ? t("ذخیره شد", "Saved")
            : t("ذخیره جست‌وجو", "Save search")}
      </button>
      <span
        id="save-search-status"
        className={`save-search__msg${status === "error" ? " is-error" : ""}`}
        role="status"
        aria-live="polite"
      >
        {message}
        {status === "saved" && (
          <>
            {" "}
            <Link href={`/${lang}/workspace/searches`}>
              {t("مشاهده در میزکار|Open in workspace")}
            </Link>
          </>
        )}
      </span>
    </span>
  );
}
