/**
 * Shared bilingual labels for the admin Metronic data grid.
 *
 * The transferred DataGrid components expose label props with English
 * defaults; Gitira renders both Persian (RTL) and English (LTR), so every
 * page must pass the same translated set instead of duplicating strings.
 */

export type AdminTableLabels = {
  rowsPerPage: string;
  perPage: string;
  info: string;
  previous: string;
  next: string;
  selectRow: string;
  selectAll: string;
  empty: string;
  loading: string;
  asc: string;
  desc: string;
  pinLeft: string;
  pinRight: string;
  unpin: string;
  moveLeft: string;
  moveRight: string;
  columns: string;
  toggleColumns: string;
  noResults: string;
  clearFilters: string;
  selected: string;
};

export function adminTableLabels(en: boolean): AdminTableLabels {
  return en
    ? {
        rowsPerPage: "Rows per page",
        perPage: "per page",
        info: "{from} - {to} of {count}",
        previous: "Previous page",
        next: "Next page",
        selectRow: "Select row",
        selectAll: "Select all rows on this page",
        empty: "No records found.",
        loading: "Loading…",
        asc: "Ascending",
        desc: "Descending",
        // Pinned columns use logical insets (inline start/end) so the same
        // control stays on the same visual edge in RTL and LTR.
        pinLeft: "Pin to start edge",
        pinRight: "Pin to end edge",
        unpin: "Unpin column",
        moveLeft: "Move left",
        moveRight: "Move right",
        columns: "Columns",
        toggleColumns: "Toggle columns",
        noResults: "No results found.",
        clearFilters: "Clear filters",
        selected: "selected",
      }
    : {
        rowsPerPage: "تعداد در صفحه",
        perPage: "در هر صفحه",
        info: "{from} تا {to} از {count}",
        previous: "صفحهٔ قبلی",
        next: "صفحهٔ بعدی",
        selectRow: "انتخاب ردیف",
        selectAll: "انتخاب همهٔ ردیف‌های این صفحه",
        empty: "موردی یافت نشد.",
        loading: "در حال بارگذاری…",
        asc: "صعودی",
        desc: "نزولی",
        pinLeft: "سنجاق به لبهٔ آغازین",
        pinRight: "سنجاق به لبهٔ پایانی",
        unpin: "برداشتن سنجاق ستون",
        moveLeft: "جابه‌جایی به چپ",
        moveRight: "جابه‌جایی به راست",
        columns: "ستون‌ها",
        toggleColumns: "نمایش ستون‌ها",
        noResults: "نتیجه‌ای یافت نشد.",
        clearFilters: "پاک کردن فیلترها",
        selected: "انتخاب‌شده",
      };
}

/** Column-header labels come from the same dictionary. */
export function adminColumnLabels(en: boolean) {
  const labels = adminTableLabels(en);
  return {
    asc: labels.asc,
    desc: labels.desc,
    pinLeft: labels.pinLeft,
    pinRight: labels.pinRight,
    unpin: labels.unpin,
    moveLeft: labels.moveLeft,
    moveRight: labels.moveRight,
    columns: labels.columns,
  };
}

/** LTR-safe numeric formatting for both interfaces. */
export function adminNumber(value: number, en: boolean): string {
  return new Intl.NumberFormat(en ? "en-US" : "fa-IR").format(value);
}

/** Locale-aware date/time; returns an em dash for missing or invalid input. */
export function adminDate(value: string | null | undefined, en: boolean, withTime = true): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(en ? "en-GB" : "fa-IR-u-ca-persian", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" as const } : {}),
  }).format(date);
}
