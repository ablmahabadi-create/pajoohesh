import { buildQuery } from "@/lib/api";

/**
 * Canonical URL state for the discovery pages (/search, /opportunities,
 * /opportunities/advanced). Every filter is a shareable query parameter so
 * Refresh, Back and Forward behave correctly and URLs can be pasted.
 *
 * Parameter names follow the backend API where possible:
 * `opportunity_type`, `acceptance_status`, `collection_type`, `country`,
 * `discipline`, `ordering`, `page`, `deadline_after/before`, `min_amount`,
 * `max_amount`, `published_after/before`, plus UI-only `view`.
 */

export type SearchMode = "all_words" | "any_word" | "exact_phrase";
export type ResultsView = "grid" | "list";

export const DEFAULT_ORDERING = "-publication_date";

export type DiscoveryQuery = {
  q: string;
  mode: SearchMode | "";
  titleOnly: boolean;
  collection: string;
  types: string[];
  statuses: string[];
  country: string;
  disciplines: string[];
  organization: string;
  applicantType: string;
  academicDegree: string;
  careerStage: string;
  supportType: string;
  coFunding: boolean;
  validity: string;
  currency: string;
  minAmount: string;
  maxAmount: string;
  publishedAfter: string;
  publishedBefore: string;
  deadlineAfter: string;
  deadlineBefore: string;
  ordering: string;
  page: number;
  view: ResultsView;
};

export type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function all(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
}

/** Parse URL search params into the canonical query shape. */
export function parseQuery(params: RawParams): DiscoveryQuery {
  const mode = first(params.mode);
  const view = first(params.view);
  return {
    q: first(params.q).slice(0, 300),
    mode: mode === "any_word" || mode === "exact_phrase" ? mode : "",
    titleOnly: first(params.title_only) === "1",
    collection: first(params.collection_type),
    types: all(params.opportunity_type),
    statuses: all(params.acceptance_status),
    country: first(params.country),
    disciplines: all(params.discipline),
    organization: first(params.organization),
    applicantType: first(params.applicant_type),
    academicDegree: first(params.academic_degree),
    careerStage: first(params.career_stage),
    supportType: first(params.support_type),
    coFunding: ["1", "true", "yes"].includes(first(params.co_funding_required)),
    validity: first(params.validity_status),
    currency: first(params.currency),
    minAmount: first(params.min_amount),
    maxAmount: first(params.max_amount),
    publishedAfter: first(params.published_after),
    publishedBefore: first(params.published_before),
    deadlineAfter: first(params.deadline_after),
    deadlineBefore: first(params.deadline_before),
    ordering: first(params.ordering) || DEFAULT_ORDERING,
    page: Math.max(1, Number(first(params.page)) || 1),
    view: view === "list" ? "list" : "grid",
  };
}

type QueryPatch = Partial<Omit<DiscoveryQuery, "page">> & { page?: number };

/** Return a copy of the query with the given changes (page resets to 1 by default). */
export function withChanges(query: DiscoveryQuery, patch: QueryPatch): DiscoveryQuery {
  return { ...query, page: 1, ...patch };
}

/** Serialize to URL search params (defaults are omitted to keep URLs clean). */
export function toUrlParams(query: DiscoveryQuery): URLSearchParams {
  const params = new URLSearchParams();
  const set = (key: string, value: string) => {
    if (value) params.append(key, value);
  };
  set("q", query.q);
  set("mode", query.mode);
  if (query.titleOnly) params.append("title_only", "1");
  set("collection_type", query.collection);
  for (const value of query.types) params.append("opportunity_type", value);
  for (const value of query.statuses) params.append("acceptance_status", value);
  set("country", query.country);
  for (const value of query.disciplines) params.append("discipline", value);
  set("organization", query.organization);
  set("applicant_type", query.applicantType);
  set("academic_degree", query.academicDegree);
  set("career_stage", query.careerStage);
  set("support_type", query.supportType);
  if (query.coFunding) params.append("co_funding_required", "true");
  set("validity_status", query.validity);
  set("currency", query.currency);
  set("min_amount", query.minAmount);
  set("max_amount", query.maxAmount);
  set("published_after", query.publishedAfter);
  set("published_before", query.publishedBefore);
  set("deadline_after", query.deadlineAfter);
  set("deadline_before", query.deadlineBefore);
  set("ordering", query.ordering === DEFAULT_ORDERING ? "" : query.ordering);
  set("page", query.page > 1 ? String(query.page) : "");
  set("view", query.view === "list" ? "list" : "");
  return params;
}

/** Full URL for the discovery pages, preserving every current filter. */
export function pageUrl(lang: string, base: string, query: DiscoveryQuery): string {
  const params = toUrlParams(query).toString();
  return `/${lang}${base}${params ? `?${params}` : ""}`;
}

/**
 * Backend query params for the opportunities/advanced endpoints.
 * Deadline dates are expanded to full datetimes (end-of-day for "before")
 * matching the API contract.
 */
export function toOpportunitiesApiParams(query: DiscoveryQuery, page?: number) {
  return {
    search: query.q,
    opportunity_type: query.types,
    collection_type: query.collection === "all" ? "all" : query.collection,
    acceptance_status: query.statuses,
    country: query.country,
    discipline: query.disciplines,
    organization: query.organization,
    applicant_type: query.applicantType,
    academic_degree: query.academicDegree,
    career_stage: query.careerStage,
    support_type: query.supportType,
    co_funding_required: query.coFunding ? "true" : "",
    validity_status: query.validity,
    currency: query.currency,
    min_amount: query.minAmount,
    max_amount: query.maxAmount,
    published_after: query.publishedAfter,
    published_before: query.publishedBefore,
    deadline_after: query.deadlineAfter ? `${query.deadlineAfter}T00:00:00` : "",
    deadline_before: query.deadlineBefore ? `${query.deadlineBefore}T23:59:59` : "",
    ordering: query.ordering,
    page: page ?? query.page,
  };
}

/** Backend query params for the /search/ endpoint (bilingual engine). */
export function toSearchApiParams(query: DiscoveryQuery, page?: number) {
  return {
    q: query.q,
    mode: query.mode,
    title_only: query.titleOnly ? "1" : "",
    collection_type: query.collection === "all" ? "all" : query.collection,
    opportunity_type: query.types,
    acceptance_status: query.statuses,
    country: query.country,
    discipline: query.disciplines,
    organization: query.organization,
    applicant_type: query.applicantType,
    academic_degree: query.academicDegree,
    career_stage: query.careerStage,
    support_type: query.supportType,
    co_funding_required: query.coFunding ? "true" : "",
    validity_status: query.validity,
    currency: query.currency,
    min_amount: query.minAmount,
    max_amount: query.maxAmount,
    published_after: query.publishedAfter,
    published_before: query.publishedBefore,
    deadline_after: query.deadlineAfter ? `${query.deadlineAfter}T00:00:00` : "",
    deadline_before: query.deadlineBefore ? `${query.deadlineBefore}T23:59:59` : "",
    page: page ?? query.page,
  };
}

/** Hidden inputs mirror current params for the no-JS GET forms. */
export function hiddenInputs(query: DiscoveryQuery, exclude: string[] = []) {
  const entries: Array<[string, string]> = [];
  const params = toUrlParams(query);
  const excluded = new Set(exclude);
  for (const [key, value] of params.entries()) {
    // Keep repeated multi-value parameters (opportunity_type, discipline, …).
    if (excluded.has(key)) continue;
    entries.push([key, value]);
  }
  return entries;
}

/** Round-trip check used by tests and saved-search payloads. */
export function toPlainFilters(query: DiscoveryQuery): Record<string, unknown> {
  return {
    mode: query.mode || undefined,
    title_only: query.titleOnly || undefined,
    collection_type: query.collection || undefined,
    opportunity_type: query.types,
    acceptance_status: query.statuses,
    country: query.country || undefined,
    discipline: query.disciplines,
    organization: query.organization || undefined,
    applicant_type: query.applicantType || undefined,
    academic_degree: query.academicDegree || undefined,
    career_stage: query.careerStage || undefined,
    support_type: query.supportType || undefined,
    co_funding_required: query.coFunding || undefined,
    validity_status: query.validity || undefined,
    currency: query.currency || undefined,
    min_amount: query.minAmount || undefined,
    max_amount: query.maxAmount || undefined,
    published_after: query.publishedAfter || undefined,
    published_before: query.publishedBefore || undefined,
    deadline_after: query.deadlineAfter || undefined,
    deadline_before: query.deadlineBefore || undefined,
  };
}

/** Shared GET form action helper. */
export function formAction(lang: string, base: string) {
  return `/${lang}${base}`;
}

export { buildQuery };
