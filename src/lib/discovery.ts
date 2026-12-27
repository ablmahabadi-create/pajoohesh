import { tr } from "@/app/catalog";
import {
  ACADEMIC_DEGREES,
  ACCEPTANCE_STATUSES,
  APPLICANT_TYPES,
  CAREER_STAGES,
  COLLECTION_TYPES,
  OPPORTUNITY_TYPES,
  SEARCH_MODES,
  SUPPORT_TYPES,
  VALIDITY_STATUSES,
  label,
} from "@/lib/labels";
import { DEFAULT_ORDERING, type DiscoveryQuery } from "@/lib/search-params";
import type { FacetCount, Facets } from "@/lib/api";

/** R04 shared discovery options. Values follow the real API filter allowlist. */

/**
 * Bilingual text helper for R04 components. Supports both styles used in the
 * codebase: t("فارسی|English") and t("فارسی", "English").
 */
export function makeT(en: boolean) {
  const piped = tr(en);
  return (fa: string, enText?: string) =>
    enText !== undefined ? (en ? enText : fa) : piped(fa);
}

export type Option = { value: string; label: string };

export function optionsFrom(map: Record<string, string>, en: boolean): Option[] {
  return Object.entries(map).map(([value, names]) => ({
    value,
    label: tr(en)(names),
  }));
}

export const ORDERINGS: Array<{ value: string; fa: string; en: string }> = [
  { value: "-publication_date", fa: "جدیدترین", en: "Newest" },
  { value: "-next_required_deadline", fa: "نزدیک‌ترین مهلت", en: "Closing soon" },
  { value: "-maximum_amount", fa: "بیشترین مبلغ", en: "Highest funding" },
  { value: "minimum_amount", fa: "کمترین حداقل مبلغ", en: "Lowest minimum funding" },
  { value: "original_title", fa: "عنوان (الفبا)", en: "Title (A–Z)" },
];

export const COLLECTION_VALUES: Option[] = [
  { value: "", label: "همه فرصت‌ها|All opportunities" },
  { value: "open", label: COLLECTION_TYPES.open },
  { value: "upcoming", label: COLLECTION_TYPES.upcoming },
  { value: "rolling", label: COLLECTION_TYPES.rolling },
  { value: "closed", label: COLLECTION_TYPES.closed },
  { value: "archived", label: COLLECTION_TYPES.archived },
];

/** Search scope: the backend maps collection_type to which record types are searched. */
export const SEARCH_COLLECTION_VALUES: Option[] = [
  { value: "", label: "همه نتایج (فرصت، نیاز و همایش)|All results (opportunities, needs and conferences)" },
  { value: "all", label: "فقط فرصت‌های پژوهشی|Opportunities only" },
  { value: "needs", label: "فقط نیازهای پژوهشی|Research needs only" },
  { value: "conferences", label: COLLECTION_TYPES.conferences },
  { value: "open", label: COLLECTION_TYPES.open },
  { value: "upcoming", label: COLLECTION_TYPES.upcoming },
  { value: "rolling", label: COLLECTION_TYPES.rolling },
  { value: "closed", label: COLLECTION_TYPES.closed },
];

export const FACET_GROUPS: Record<string, string> = {
  opportunity_type: "نوع فرصت|Opportunity type",
  acceptance_status: "وضعیت|Status",
  validity_status: "اعتبار داده|Data validity",
  currency: "ارز|Currency",
  country: "کشور|Country",
  discipline: "حوزه علمی|Discipline",
  organization: "سازمان|Organization",
};

export function orderingOptions(en: boolean): Option[] {
  return ORDERINGS.map((item) => ({ value: item.value, label: en ? item.en : item.fa }));
}

export function facetCount(
  facets: Facets | undefined,
  key: string,
  value: string,
): number | null {
  const counts = facets?.[key];
  if (!counts) return null;
  const found = counts.find((item) => item.value === value);
  return found ? found.count : 0;
}

export function facetValues(facets: Facets | undefined, key: string): FacetCount[] {
  return facets?.[key] ?? [];
}

export function activeFilterCount(query: DiscoveryQuery): number {
  let count = 0;
  if (query.q.trim()) count += 1;
  if (query.mode) count += 1;
  if (query.titleOnly) count += 1;
  if (query.collection) count += 1;
  count += query.types.length;
  count += query.statuses.length;
  if (query.country) count += 1;
  count += query.disciplines.length;
  if (query.organization) count += 1;
  if (query.applicantType) count += 1;
  if (query.academicDegree) count += 1;
  if (query.careerStage) count += 1;
  if (query.supportType) count += 1;
  if (query.coFunding) count += 1;
  if (query.validity) count += 1;
  if (query.currency) count += 1;
  if (query.minAmount) count += 1;
  if (query.maxAmount) count += 1;
  if (query.publishedAfter) count += 1;
  if (query.publishedBefore) count += 1;
  if (query.deadlineAfter) count += 1;
  if (query.deadlineBefore) count += 1;
  if (query.ordering !== DEFAULT_ORDERING) count += 1;
  return count;
}

/** Safe display text for API JSON values (criteria values, document lists, steps). */
export function valueText(value: unknown, en: boolean): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "boolean") {
    return value ? (en ? "Yes" : "بله") : en ? "No" : "خیر";
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => valueText(item, en))
      .filter(Boolean)
      .join(en ? ", " : "، ");
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.allowed)) {
      return valueText(record.allowed, en);
    }
    if (Array.isArray(record.values)) {
      return valueText(record.values, en);
    }
    const parts = ["label", "title", "name", "value", "description", "text"]
      .map((key) => record[key])
      .filter((part) => typeof part === "string" && part.trim());
    if (parts.length) return parts.join(en ? " — " : " — ");
    return JSON.stringify(value);
  }
  return String(value);
}

/** Accept only http(s) URLs from API data before rendering them as links. */
export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

export function statusTone(status: string | null | undefined): string {
  switch (status) {
    case "open":
      return "success";
    case "upcoming":
      return "warning";
    case "closed":
    case "cancelled":
    case "suspended":
      return "danger";
    case "rolling":
      return "info";
    default:
      return "neutral";
  }
}

export type DeadlineInfo = {
  days: number | null;
  label: string | null;
  expired: boolean;
  tone: "danger" | "warning" | "neutral";
};

export function deadlineInfo(
  deadline: string | null | undefined,
  today: string,
  lang: string,
): DeadlineInfo {
  const info = deadlineState(deadline, today, lang);
  return info;
}

function deadlineState(
  deadline: string | null | undefined,
  today: string,
  lang: string,
): DeadlineInfo {
  if (!deadline) return { days: null, label: null, expired: false, tone: "neutral" };
  const time = Date.parse(deadline);
  if (Number.isNaN(time)) return { days: null, label: null, expired: false, tone: "neutral" };
  const dayStart = Date.parse(`${today}T00:00:00Z`);
  const deadlineDay = new Date(time).toISOString().slice(0, 10);
  const days = Math.round((Date.parse(`${deadlineDay}T00:00:00Z`) - dayStart) / 86400000);
  const en = lang === "en";
  const fmt = (n: number) => n.toLocaleString(en ? "en" : "fa-IR");
  if (days < 0) {
    return { days, label: en ? "Deadline passed" : "مهلت گذشته", expired: true, tone: "danger" };
  }
  const label =
    days === 0
      ? en
        ? "Closes today"
        : "امروز آخرین مهلت"
      : days === 1
        ? en
          ? "1 day left"
          : "۱ روز باقی‌مانده"
        : en
          ? `${fmt(days)} days left`
          : `${fmt(days)} روز باقی‌مانده`;
  return { days, label, expired: false, tone: days <= 7 ? "warning" : "neutral" };
}

export { label, ACADEMIC_DEGREES, ACCEPTANCE_STATUSES, APPLICANT_TYPES, CAREER_STAGES, COLLECTION_TYPES, OPPORTUNITY_TYPES, SEARCH_MODES, SUPPORT_TYPES, VALIDITY_STATUSES };
