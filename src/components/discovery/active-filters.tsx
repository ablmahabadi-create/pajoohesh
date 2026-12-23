"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import type { Country, Discipline, Organization } from "@/lib/api";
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
  makeT,
} from "@/lib/discovery";
import { formatAmount } from "@/lib/format";
import {
  DEFAULT_ORDERING,
  pageUrl,
  withChanges,
  type DiscoveryQuery,
} from "@/lib/search-params";
import { ORDERINGS } from "@/lib/discovery";

type Chip = { key: string; label: string; remove: Partial<DiscoveryQuery> };

/**
 * Active-filter chips with one-click removal. Every chip is derived from the
 * URL query, so the state is always shareable and survives Refresh/Back.
 */
export function ActiveFilters({
  lang,
  base,
  query,
  en,
  countries,
  disciplines,
  organizations,
  showQueryChip = true,
}: {
  lang: string;
  base: string;
  query: DiscoveryQuery;
  en: boolean;
  countries: Country[];
  disciplines: Discipline[];
  organizations: Organization[];
  showQueryChip?: boolean;
}) {
  const router = useRouter();
  const t = makeT(en);
  const chips: Chip[] = [];

  if (showQueryChip && query.q.trim()) {
    chips.push({
      key: "q",
      label: `${t("عبارت|Query")}: ${query.q.trim()}`,
      remove: { q: "" },
    });
  }
  if (query.mode) {
    chips.push({
      key: "mode",
      label: `${t("حالت|Mode")}: ${label(SEARCH_MODES, query.mode, en)}`,
      remove: { mode: "" },
    });
  }
  if (query.titleOnly) {
    chips.push({
      key: "title_only",
      label: t("فقط عنوان‌ها|Titles only"),
      remove: { titleOnly: false },
    });
  }
  if (query.collection) {
    chips.push({
      key: "collection_type",
      label: label(COLLECTION_TYPES, query.collection, en),
      remove: { collection: "" },
    });
  }
  for (const value of query.types) {
    chips.push({
      key: `type-${value}`,
      label: label(OPPORTUNITY_TYPES, value, en),
      remove: { types: query.types.filter((item) => item !== value) },
    });
  }
  for (const value of query.statuses) {
    chips.push({
      key: `status-${value}`,
      label: label(ACCEPTANCE_STATUSES, value, en),
      remove: { statuses: query.statuses.filter((item) => item !== value) },
    });
  }
  if (query.country) {
    const country = countries.find(
      (item) => item.iso_code.toUpperCase() === query.country.toUpperCase(),
    );
    chips.push({
      key: "country",
      label: `${t("کشور|Country")}: ${country ? (en ? country.name_en : country.name_fa) : query.country}`,
      remove: { country: "" },
    });
  }
  for (const value of query.disciplines) {
    const item = disciplines.find((entry) => String(entry.id) === value);
    chips.push({
      key: `discipline-${value}`,
      label: item ? (en ? item.name_en : item.name_fa) : value,
      remove: { disciplines: query.disciplines.filter((entry) => entry !== value) },
    });
  }
  if (query.organization) {
    const org = organizations.find((item) => String(item.id) === query.organization);
    chips.push({
      key: "organization",
      label: org ? (en ? org.name_en || org.name : org.name_fa || org.name) : query.organization,
      remove: { organization: "" },
    });
  }
  if (query.applicantType) {
    chips.push({
      key: "applicant_type",
      label: `${t("مخاطب|Applicant")}: ${label(APPLICANT_TYPES, query.applicantType, en)}`,
      remove: { applicantType: "" },
    });
  }
  if (query.academicDegree) {
    chips.push({
      key: "academic_degree",
      label: `${t("مقطع|Degree")}: ${label(ACADEMIC_DEGREES, query.academicDegree, en)}`,
      remove: { academicDegree: "" },
    });
  }
  if (query.careerStage) {
    chips.push({
      key: "career_stage",
      label: `${t("مرحله شغلی|Career stage")}: ${label(CAREER_STAGES, query.careerStage, en)}`,
      remove: { careerStage: "" },
    });
  }
  if (query.supportType) {
    chips.push({
      key: "support_type",
      label: `${t("نوع حمایت|Support")}: ${label(SUPPORT_TYPES, query.supportType, en)}`,
      remove: { supportType: "" },
    });
  }
  if (query.coFunding) {
    chips.push({
      key: "co_funding_required",
      label: t("تأمین مالی مشترک الزامی|Co-funding required"),
      remove: { coFunding: false },
    });
  }
  if (query.validity) {
    chips.push({
      key: "validity_status",
      label: `${t("اعتبار داده|Data validity")}: ${label(VALIDITY_STATUSES, query.validity, en)}`,
      remove: { validity: "" },
    });
  }
  if (query.currency) {
    chips.push({
      key: "currency",
      label: `${t("ارز|Currency")}: ${query.currency}`,
      remove: { currency: "" },
    });
  }
  if (query.minAmount || query.maxAmount) {
    const amount = formatAmount(lang, query.currency, query.minAmount, query.maxAmount, null);
    chips.push({
      key: "amount",
      label: `${t("بودجه|Budget")}: ${
        amount || [query.minAmount, query.maxAmount].filter(Boolean).join(" – ")
      }`,
      remove: { minAmount: "", maxAmount: "" },
    });
  }
  if (query.publishedAfter || query.publishedBefore) {
    chips.push({
      key: "published",
      label: `${t("انتشار|Published")}: ${[query.publishedAfter, query.publishedBefore]
        .filter(Boolean)
        .join(" – ")}`,
      remove: { publishedAfter: "", publishedBefore: "" },
    });
  }
  if (query.deadlineAfter || query.deadlineBefore) {
    chips.push({
      key: "deadline",
      label: `${t("مهلت|Deadline")}: ${[query.deadlineAfter, query.deadlineBefore]
        .filter(Boolean)
        .join(" – ")}`,
      remove: { deadlineAfter: "", deadlineBefore: "" },
    });
  }
  if (query.ordering !== DEFAULT_ORDERING) {
    const ordering = ORDERINGS.find((item) => item.value === query.ordering);
    chips.push({
      key: "ordering",
      label: `${t("مرتب‌سازی|Sort")}: ${ordering ? (en ? ordering.en : ordering.fa) : query.ordering}`,
      remove: { ordering: DEFAULT_ORDERING },
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="active-filters" aria-label={t("فیلترهای فعال|Active filters")}>
      <span className="active-filters__label">{t("فیلترهای فعال", "Active filters")}:</span>
      <div className="active-chips">
        {chips.map((chip) => (
          <span className="active-chip" key={chip.key}>
            <span>{chip.label}</span>
            <button
              type="button"
              aria-label={`${t("حذف فیلتر", "Remove filter")}: ${chip.label}`}
              title={t("حذف فیلتر", "Remove filter")}
              onClick={() =>
                router.push(
                  pageUrl(lang, base, withChanges(query, { ...chip.remove, page: 1 })),
                  { scroll: false },
                )
              }
            >
              <X size={14} aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="link-btn"
        onClick={() => router.push(`/${lang}${base}`, { scroll: false })}
      >
        {t("پاک کردن همه", "Clear all")}
      </button>
    </div>
  );
}
