/** Locale-aware date and money formatting shared by server pages. */

export function formatDate(value: string | null | undefined, lang: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "en" ? "en" : "fa-IR", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

/** Jalali and Gregorian side by side — both calendars, always. */
export function formatDateDual(value: string | null | undefined, lang: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  if (lang === "en") return formatDate(value, "en");
  const jalali = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
  const gregorian = new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
  return `${jalali} (${gregorian})`;
}

/** Exact timestamp for verification/last-checked fields. */
export function formatDateTime(value: string | null | undefined, lang: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "en" ? "en" : "fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

/** Today in Tehran (YYYY-MM-DD) — matches the homepage's server clock. */
export function tehranToday() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
}

/** Whole days between today (Tehran) and an ISO deadline. */
export function daysLeft(deadline: string | null | undefined, today: string): number | null {
  if (!deadline) return null;
  const time = Date.parse(deadline);
  if (Number.isNaN(time)) return null;
  const dayStart = Date.parse(`${today}T00:00:00Z`);
  const deadlineDay = new Date(time).toISOString().slice(0, 10);
  return Math.round((Date.parse(`${deadlineDay}T00:00:00Z`) - dayStart) / 86400000);
}

/** "۳ روز باقی‌مانده" / "3 days left" — null when the deadline passed. */
export function deadlineLabel(days: number | null, lang: string): string | null {
  if (days === null) return null;
  const en = lang === "en";
  const fmt = (n: number) => n.toLocaleString(en ? "en" : "fa-IR");
  if (days === 0) return en ? "Closes today" : "امروز آخرین مهلت";
  if (days === 1) return en ? "1 day left" : "۱ روز باقی‌مانده";
  if (days > 1) return en ? `${fmt(days)} days left` : `${fmt(days)} روز باقی‌مانده`;
  return null;
}

/**
 * ISO datetime N days from now — the `closing` quick filter needs a real
 * deadline_before value computed at request time on the server.
 */
export function deadlineWithin(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  IRR: "ریال|IRR",
};

/** Localized amount range with currency; returns "" when no amount exists. */
export function formatAmount(
  lang: string,
  currency?: string | null,
  minimum?: string | null,
  maximum?: string | null,
  fixed?: string | null,
): string {
  const en = lang === "en";
  const fmt = (raw: string | null | undefined) => {
    if (!raw) return null;
    const value = Number(raw);
    if (!Number.isFinite(value)) return null;
    const formatted = new Intl.NumberFormat(en ? "en" : "fa-IR", {
      notation: value >= 100000 ? "compact" : "standard",
      maximumFractionDigits: 0,
    }).format(value);
    return formatted;
  };
  const cur = (currency || "").toUpperCase();
  const symbol = en
    ? CURRENCY_SYMBOLS[cur]?.split("|")[0] ?? cur
    : CURRENCY_SYMBOLS[cur]?.split("|")[1] ?? (currency || "");
  const lo = fmt(minimum);
  const hi = fmt(maximum);
  const fx = fmt(fixed);
  if (fx) return `${fx}${symbol ? ` ${symbol}` : ""}`;
  if (lo && hi) return `${lo} – ${hi}${symbol ? ` ${symbol}` : ""}`;
  if (hi) return `${en ? "up to" : "تا"} ${hi}${symbol ? ` ${symbol}` : ""}`;
  if (lo) return `${en ? "from" : "از"} ${lo}${symbol ? ` ${symbol}` : ""}`;
  return "";
}
