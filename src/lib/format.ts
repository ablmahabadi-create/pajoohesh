/** Locale-aware date formatting shared by server pages (UTC for stability). */
export function formatDate(value: string | null | undefined, lang: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "en" ? "en" : "fa-IR", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

/** Today in Tehran (YYYY-MM-DD) — matches the homepage's server clock. */
export function tehranToday() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
}
