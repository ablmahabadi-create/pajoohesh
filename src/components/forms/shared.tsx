"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CheckCircle2, SearchCheck, WifiOff } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { makeT } from "@/lib/discovery";

export const STATUS_LABELS: Record<string, string> = {
  received: "دریافت شد|Received",
  validated: "اعتبارسنجی شد|Validated",
  review: "در حال بررسی|Under review",
  verified: "تأیید شد|Verified",
  approved: "تأیید شد|Approved",
  rejected: "رد شد|Rejected",
  published: "منتشر شد|Published",
  returned: "برای اصلاح برگشت|Returned for correction",
  new: "جدید|New",
  in_progress: "در حال بررسی|In progress",
  resolved: "حل شد|Resolved",
  closed: "بسته شد|Closed",
};

/** Turn an API error into a short, honest bilingual message. */
export function errorMessage(error: unknown, en: boolean): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return en
        ? "Could not reach the server. Check your connection and try again."
        : "ارتباط با سرور برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.";
    }
    if (error.status === 400) {
      return en
        ? `Some fields are invalid: ${error.message}`
        : `برخی فیلدها نامعتبر هستند: ${error.message}`;
    }
    if (error.status === 429) {
      return en
        ? "Too many requests. Wait a moment and try again."
        : "درخواست‌ها زیاد است. کمی صبر کنید و دوباره تلاش کنید.";
    }
    return en
      ? `The server returned an error (${error.status}). Please try again.`
      : `سرور خطا برگرداند (${error.status}). لطفاً دوباره تلاش کنید.`;
  }
  return en ? "Submission failed. Please try again." : "ارسال انجام نشد. لطفاً دوباره تلاش کنید.";
}

export function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidEmail(value: string): boolean {
  if (!value.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function splitList(value: string): string[] {
  return value
    .split(/[,\n،؛;]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function FormProgress({
  steps,
  current,
  en,
}: {
  steps: Array<{ fa: string; en: string }>;
  current: number;
  en: boolean;
}) {
  return (
    <ol className="form-steps" aria-label={en ? "Form steps" : "مراحل فرم"}>
      {steps.map((step, index) => (
        <li
          key={step.en}
          className={
            index === current ? "is-current" : index < current ? "is-done" : undefined
          }
          aria-current={index === current ? "step" : undefined}
        >
          <span aria-hidden="true">{index + 1}</span>
          {en ? step.en : step.fa}
        </li>
      ))}
    </ol>
  );
}

export function PreviewList({
  rows,
  en,
}: {
  rows: Array<[string, string]>;
  en: boolean;
}) {
  const filled = rows.filter(([, value]) => value && value.trim());
  if (filled.length === 0) {
    return <p className="muted">{en ? "Nothing to preview yet." : "هنوز موردی برای پیش‌نمایش نیست."}</p>;
  }
  return (
    <dl className="preview-list">
      {filled.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <bdi>{value}</bdi>
          </dd>
        </div>
      ))}
      <div>
        <dt>{en ? "Consent" : "رضایت"}</dt>
        <dd>{en ? "Agreed to submit and review" : "موافقت با ارسال و بررسی"}</dd>
      </div>
    </dl>
  );
}

export function TrackingResult({
  trackingId,
  lang,
  title,
  children,
}: {
  trackingId: string;
  lang: string;
  title?: string;
  children?: ReactNode;
}) {
  const en = lang === "en";
  const t = makeT(en);
  return (
    <section className="panel form-success" role="status" aria-live="polite">
      <h2 className="panel-title">
        <CheckCircle2 size={19} aria-hidden="true" />
        {title || t("درخواست شما ثبت شد|Your request was received")}
      </h2>
      {children}
      {trackingId && (
        <p>
          {t("کد رهگیری شما:|Your tracking code:")}{" "}
          <b className="tracking-code ltr-inline">{trackingId}</b>
        </p>
      )}
      <p className="muted">
        {t(
          "این کد را نگه دارید تا وضعیت بررسی را ببینید. درخواست شما در صف بررسی تحریریه قرار گرفت.|Keep this code to check the review status. Your request entered the editorial review queue.",
        )}
      </p>
      <div className="chip-wrap">
        <Link className="outline sm" href={`/${lang}`}>
          {t("بازگشت به صفحه اصلی|Back to home")}
        </Link>
        <Link className="outline sm" href={`/${lang}/help`}>
          {t("راهنمای استفاده|User guide")}
        </Link>
      </div>
    </section>
  );
}

type TrackingKind = "suggestion" | "record" | "correction";

/** Public tracking lookup: the visitor enters the code printed after submission. */
export function TrackingLookup({ kind, lang }: { kind: TrackingKind; lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  async function lookup() {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setError(t("کد رهگیری را وارد کنید.|Enter a tracking code."));
      setResult(null);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (kind === "correction") {
        setResult(await api.submissions.correctionStatus(trimmed));
      } else if (kind === "record") {
        setResult(await api.submissions.recordSuggestionStatus(trimmed));
      } else {
        setResult(await api.submissions.suggestionStatus(trimmed));
      }
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError && err.status === 404) {
        setError(t("کد رهگیری یافت نشد. کد را دوباره بررسی کنید.|Tracking code not found. Check the code again."));
      } else {
        setError(errorMessage(err, en));
      }
    } finally {
      setBusy(false);
    }
  }

  const status = typeof result?.status === "string" ? result.status : "";
  const statusLabel = status ? t(STATUS_LABELS[status] || status) : "";
  const title = typeof result?.title === "string" ? result.title : "";
  const createdAt = typeof result?.created_at === "string" ? result.created_at : "";

  return (
    <section className="panel tracking-lookup" aria-labelledby="tracking-lookup-title">
      <h2 className="panel-title" id="tracking-lookup-title">
        <SearchCheck size={18} aria-hidden="true" />
        {t("پیگیری کد رهگیری|Check a tracking code")}
      </h2>
      <p className="muted">
        {t(
          "کدی را که پس از ارسال گرفتید وارد کنید تا وضعیت بررسی آن را ببینید.|Enter the code you received after submitting to see its review status.",
        )}
      </p>
      <form
        className="tracking-form"
        onSubmit={(event) => {
          event.preventDefault();
          void lookup();
        }}
      >
        <label className="form-field">
          <span>{t("کد رهگیری|Tracking code")}</span>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="A1B2C3D4E5F6"
            dir="ltr"
            maxLength={24}
            autoComplete="off"
          />
        </label>
        <button className="primary sm" type="submit" disabled={busy}>
          {busy ? "…" : t("بررسی وضعیت|Check status")}
        </button>
      </form>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <div className="tracking-result" role="status" aria-live="polite">
          <p>
            {t("وضعیت:|Status:")} <strong className="badge badge--info">{statusLabel}</strong>
          </p>
          {title && <p className="muted">{title}</p>}
          {createdAt && (
            <p className="muted">
              {t("زمان ثبت:|Submitted at:")} <bdi className="ltr-inline">{createdAt.slice(0, 16).replace("T", " ")}</bdi>
            </p>
          )}
          {typeof result.resolution === "string" && result.resolution && (
            <p className="muted">
              {t("نتیجه بررسی:|Review outcome:")} <bdi>{result.resolution}</bdi>
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function OfflineHint({ en }: { en: boolean }) {
  return (
    <p className="muted form-hint">
      <WifiOff size={14} aria-hidden="true" />{" "}
      {en
        ? "If your connection drops, the form keeps what you typed. Submit again when you are back online."
        : "اگر اتصال قطع شود، مطالب نوشته‌شده در فرم باقی می‌ماند. پس از برقراری اتصال دوباره ارسال کنید."}
    </p>
  );
}
