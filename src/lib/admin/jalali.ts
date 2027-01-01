export function isoToJalali(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return year && month && day ? `${year}/${month}/${day}` : "";
}

export function jalaliToIso(value: string): string | null {
  const match = value.trim().match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (!match) return null;
  const [, year, month, day] = match;
  const targetYear = Number(year);
  const targetMonth = Number(month);
  const targetDay = Number(day);
  const start = new Date("1990-01-01T00:00:00Z");
  const end = new Date("2110-12-31T00:00:00Z");
  for (let cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(cursor);
    const currentYear = Number(parts.find((part) => part.type === "year")?.value);
    const currentMonth = Number(parts.find((part) => part.type === "month")?.value);
    const currentDay = Number(parts.find((part) => part.type === "day")?.value);
    if (currentYear === targetYear && currentMonth === targetMonth && currentDay === targetDay) {
      return cursor.toISOString().slice(0, 10);
    }
  }
  return null;
}