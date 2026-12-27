// Browser calls go to the same origin by default; next.config.ts rewrites
// /api/v1/* to the PajouhNama backend, so no CORS or localhost assumption is
// needed. Set NEXT_PUBLIC_API_BASE_URL to call another API host directly.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api/v1";

export type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
    request_id?: string;
  };
  detail?: string;
  [key: string]: unknown;
};

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    details?: unknown,
    requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export type Paginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
  facets?: Record<string, Array<{ value: string; count: number }>>;
};

export type LocalizedTitles = {
  fa?: string;
  en?: string;
  [key: string]: string | undefined;
};

export type OpportunityListItem = {
  id: string;
  slug: string;
  internal_id?: string;
  official_id?: string;
  record_type?: string;
  opportunity_type?: string;
  original_title: string;
  original_language?: string;
  localized_titles?: LocalizedTitles;
  short_title?: string;
  summary?: string;
  program_name?: string;
  acceptance_status?: string;
  derived_acceptance_status?: string;
  validity_status?: string;
  currency?: string;
  minimum_amount?: string | null;
  maximum_amount?: string | null;
  fixed_amount?: string | null;
  support_types?: string[];
  publication_date?: string | null;
  next_deadline?: string | null;
  discipline_names?: Array<{ code: string; name_fa: string; name_en: string }>;
  country_names?: Array<{ iso_code: string; name_fa: string; name_en: string }>;
  organization_names?: Array<{ id: number; name: string; name_fa?: string }>;
  version?: number;
};

export type OpportunityCriterion = {
  id: number;
  criterion_type: string;
  criterion_title: string;
  value?: unknown;
  mandatory?: boolean;
  original_text?: string;
  language?: string;
  notes?: string;
  verification_status?: string;
  machine_evaluable?: boolean;
  unknown_status?: boolean;
};

export type OpportunityDateEvent = {
  id: number;
  event_type: string;
  label: string;
  original_value?: string;
  normalized_value?: string;
  calendar?: string;
  timezone?: string;
  precision?: string;
  mandatory?: boolean;
  status?: string;
  evidence?: string;
  source_url?: string;
};

export type OpportunityEvidence = {
  id: number;
  field_name?: string;
  source_name?: string;
  document_name?: string;
  source_url?: string;
  page_number?: string | number | null;
  section_number?: string | null;
  checked_at?: string | null;
  extraction_method?: string;
  verification_status?: string;
  notes?: string;
};

export type OpportunityOrgLink = {
  id: number;
  name: string;
  name_fa?: string;
  role?: string;
  notes?: string;
};

export type OpportunityCountryLink = {
  id: number;
  iso_code: string;
  name_fa: string;
  name_en: string;
  role?: string;
  notes?: string;
};

export type OpportunityDisciplineLink = {
  id: number;
  code: string;
  name_fa: string;
  name_en: string;
  is_primary?: boolean;
};

export type OpportunityDetail = OpportunityListItem & {
  main_objective?: string;
  description?: string | null;
  official_url?: string;
  localized_summaries?: LocalizedTitles;
  localized_descriptions?: LocalizedTitles;
  background?: string;
  problem_statement?: string;
  research_need?: string;
  secondary_objectives?: unknown[];
  research_questions?: unknown[];
  expected_outputs?: unknown[];
  expected_outcomes?: unknown[];
  deliverables?: unknown[];
  scope?: string;
  methodology?: string;
  eligibility_criteria?: OpportunityCriterion[];
  eligibility_exceptions?: unknown;
  unknown_eligibility_items?: unknown;
  date_events?: OpportunityDateEvent[];
  financial_information?: Record<string, unknown> | null;
  evidence_items?: OpportunityEvidence[];
  amendment_records?: Array<{
    id: number;
    title?: string;
    description?: string;
    url?: string;
    published_at?: string | null;
  }>;
  change_events?: Array<{
    id: number;
    event_type?: string;
    changed_field?: string;
    old_value?: unknown;
    new_value?: unknown;
    occurred_at?: string;
    version?: number;
  }>;
  organization_links_detail?: OpportunityOrgLink[];
  country_links_detail?: OpportunityCountryLink[];
  discipline_links_detail?: OpportunityDisciplineLink[];
  deadline_precision_warning?: string | null;
  original_source_url?: string;
  official_announcement_url?: string;
  official_program_url?: string;
  application_url?: string;
  registration_url?: string;
  guidelines_url?: string;
  application_form_url?: string;
  required_documents?: unknown[];
  optional_documents?: unknown[];
  application_steps?: unknown[];
  evaluation_process?: string;
  submission_instructions?: string;
  submission_platform?: string;
  public_contact_information?: string;
  co_funding_required?: boolean | null;
  local_host_required?: boolean;
  physical_presence_required?: boolean;
  remote_participation_allowed?: boolean;
  iran_participation_status?: string;
  international_participation_allowed?: boolean;
  co_funding_amount?: string | number | null;
  co_funding_percentage?: string | number | null;
  funding_mechanism?: string;
  funding_duration?: string;
  number_of_awards?: number | null;
  eligible_costs?: unknown[];
  ineligible_costs?: unknown[];
  non_financial_support?: string;
  payment_method?: string;
  disbursement_schedule?: string;
  payment_restrictions?: string;
  financial_notes?: string;
  program_year?: number | null;
};

export type SearchSuggestion =
  | { type: "glossary"; term: string; language?: string }
  | { type: "opportunity"; id: string; title: string };

export type SearchSuggestionsResponse = {
  results?: SearchSuggestion[];
};

export type FacetCount = { value: string; count: number };

export type Facets = Record<string, FacetCount[] | undefined>;

export type FacetsResponse = {
  count: number;
  facets?: Facets;
};

export type EligibilityCriterionResult = {
  criterion_id: string;
  criterion_title: string;
  user_value?: unknown;
  required_value?: unknown;
  result: "compatible" | "mismatch" | "needs_review" | string;
  reason?: string;
  mandatory?: boolean;
  evidence?: string;
  source_reference?: string;
  related_document?: string;
  clarification_question?: string;
  aspect?: string;
};

export type EligibilityResponse = {
  generated_at?: string;
  overall_result:
    | "mismatch"
    | "needs_review"
    | "compatible_with_checked_criteria"
    | string;
  overall_note?: string;
  criteria?: EligibilityCriterionResult[];
  aspects?: Record<string, { label?: string; result?: string }>;
};

export type ResearchNeed = {
  id: string;
  slug?: string;
  title?: string;
  original_title?: string;
  localized_titles?: LocalizedTitles;
  short_title?: string;
  summary?: string;
  problem_statement?: string;
  background?: string;
  necessity?: string;
  main_objective?: string;
  research_questions?: unknown[];
  expected_results?: unknown[];
  expected_outputs?: unknown[];
  applications_of_results?: string;
  main_discipline?: number | null;
  main_discipline_name?: string;
  keywords?: string[];
  required_research_type?: string;
  priority?: string;
  suitable_for_masters?: boolean;
  suitable_for_phd?: boolean;
  collaboration_proposal_allowed?: boolean;
  desired_applicant_types?: string[];
  required_degree?: string;
  career_stage?: string;
  funding_status?: string;
  funding_information?: Record<string, unknown>;
  deadline?: string | null;
  publication_date?: string | null;
  last_reviewed_at?: string | null;
  expression_of_interest_url?: string;
  public_contact?: Record<string, unknown>;
  official_id?: string;
  internal_id?: string;
  organization?: number | null;
  organization_name?: string;
  country?: number | null;
  country_name_fa?: string;
  country_name_en?: string;
  status?: string;
  is_actionable?: boolean;
  validity_status?: string;
  publication_status?: string;
};

export type Country = {
  id: number;
  iso_code: string;
  iso3_code?: string;
  name_fa: string;
  name_en: string;
  original_name?: string;
  region?: string;
  continent?: string;
  aliases?: string[];
  is_active?: boolean;
};

export type Discipline = {
  id: number;
  code: string;
  name_fa: string;
  name_en: string;
  description?: string;
  parent_code?: string | null;
  parent_name_fa?: string | null;
  classification_system?: string;
  is_active?: boolean;
};

export type Organization = {
  id: number;
  name: string;
  original_name?: string;
  name_fa?: string;
  name_en?: string;
  short_name?: string;
  organization_type?: string;
  country?: number | null;
  country_name_fa?: string;
  country_name_en?: string;
  country_iso?: string;
  city?: string;
  description?: string;
  official_website?: string;
  support_types?: string[];
  research_fields?: Array<{ code: string; name_fa: string; name_en: string }>;
};

export type ResearchProgram = {
  id: number;
  slug?: string;
  name: string;
  original_name?: string;
  short_name?: string;
  localized_names?: LocalizedTitles;
  description?: string;
  objectives?: string;
  program_year?: number;
  total_program_budget?: string | null;
  currency?: string;
  general_eligibility?: string;
  official_program_url?: string;
  validity_status?: string;
  sponsors?: Array<{ id: number; name: string; name_fa?: string }>;
  rounds?: Array<{
    id: number;
    round_label?: string;
    deadline?: string | null;
    opening_date?: string | null;
    description?: string;
  }>;
};

export type Source = {
  id: number;
  name: string;
  owner?: string;
  short_name?: string;
  name_fa?: string;
  country?: number | null;
  country_name_fa?: string;
  country_name_en?: string;
  language?: string;
  base_url?: string;
  listing_url?: string;
  data_category?: string;
  opportunity_types?: string[];
  coverage_status?: string;
  description?: string;
  last_successful_check_at?: string | null;
  last_failed_check_at?: string | null;
  status?: string;
  last_checked_at?: string | null;
};


// ── R08 Conferences ────────────────────────────────────────────────────────
export type ConferenceIndexing = {
  id: number;
  conference: string;
  index_name: string;
  other_index_name?: string;
  index_display?: string;
  verification_status: string;
  verification_display?: string;
  is_verified: boolean;
  evidence_url?: string;
  verified_at?: string | null;
  verified_by?: number | null;
  notes?: string;
  created_at?: string;
  updated_at?: string;
};

export type ConferenceDeadlineExtension = {
  id: number;
  conference: string;
  field_name: string;
  field_display?: string;
  old_value: string | null;
  new_value: string;
  reason: string;
  extended_by?: number | null;
  created_at: string;
};

export type ConferenceListItem = {
  id: string;
  slug: string;
  title_fa: string;
  title_en: string;
  title_localized?: { fa?: string; en?: string };
  acronym: string;
  round: string;
  event_type: string;
  scope: string;
  attendance_mode: string;
  poster_url?: string;
  website_url?: string;
  country?: number | null;
  country_name_fa?: string;
  country_name_en?: string;
  country_iso?: string;
  city: string;
  venue?: string;
  start_date: string | null;
  end_date: string | null;
  acceptance_start: string | null;
  abstract_deadline: string | null;
  paper_deadline: string | null;
  result_announcement?: string | null;
  final_version_deadline?: string | null;
  early_registration_deadline: string | null;
  registration_deadline: string | null;
  is_extended: boolean;
  paper_acceptance_status: "open" | "upcoming" | "closed" | "unknown" | string;
  registration_status: "open" | "closed" | "unknown" | string;
  event_status: "upcoming" | "ongoing" | "finished" | "unknown" | string;
  verified_indexes: string[];
  claimed_indexes: string[];
  discipline_names: Array<{ id?: number; code: string; name_fa: string; name_en: string }>;
  organizer_names: Array<{ id: number; name: string; name_fa?: string; name_en?: string }>;
  scientific_topics?: unknown[];
  languages?: string[];
  last_validated_at?: string | null;
  published_at?: string | null;
  version?: number;
};

export type ConferenceDetail = ConferenceListItem & {
  introduction_fa?: string;
  introduction_en?: string;
  submission_conditions_fa?: string;
  submission_conditions_en?: string;
  fees?: Record<string, unknown>;
  contact_information?: Record<string, unknown>;
  files?: Array<Record<string, unknown>>;
  website_url?: string;
  registration_url?: string;
  paper_submission_url?: string;
  primary_source?: number | null;
  primary_source_name?: string;
  indexings?: ConferenceIndexing[];
  deadline_extensions?: ConferenceDeadlineExtension[];
  organizers_detail?: Array<{
    id: number;
    name: string;
    name_fa?: string;
    name_en?: string;
    official_website?: string;
    country_name_fa?: string;
    country_name_en?: string;
  }>;
  sponsors_detail?: Array<{
    id: number;
    name: string;
    name_fa?: string;
    name_en?: string;
    official_website?: string;
  }>;
  sources_detail?: Array<{ id: number; name: string; base_url?: string }>;
  timeline?: Array<{ field: string; label: string; date: string }>;
};

export type ConferenceCalendarEntry = {
  conference_id: string;
  slug: string;
  acronym: string;
  title_fa: string;
  title_en: string;
  kind: string;
  label: string;
  date: string;
  url: string;
};

export type ConferenceCalendarResponse = {
  month: string;
  start: string;
  end: string;
  count: number;
  results: ConferenceCalendarEntry[];
};

export type SearchHit = {
  record_type: "opportunity" | "need" | "conference" | string;
  id: string;
  matched_field?: string;
  rank_tier?: number;
  data: OpportunityListItem | ResearchNeed | ConferenceListItem;
};

export type SearchResponse = Paginated<SearchHit> & {
  query?: {
    raw: string;
    normalized: string;
    mode: string;
    expanded?: boolean;
    expanded_terms?: string[];
  };
  related?: SearchHit[];
  related_terms?: string[];
};

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  date_joined?: string;
  profile?: Record<string, unknown> & {
    phone_number?: string;
    email_verified_at?: string | null;
    phone_verified_at?: string | null;
  };
  preferences?: Record<string, unknown>;
};

export type AuthTokens = {
  access: string;
  refresh: string;
  user?: AuthUser;
};

// R07 workspace contracts live in workspace-types.ts and are re-exported here
// so existing `import { ... } from "@/lib/api"` call sites keep compiling.
export type {
  SavedOpportunity,
  SavedOpportunityInput,
  SavedOpportunityPatch,
  SavedConference,
  SavedConferenceInput,
  SavedConferencePatch,
  Folder,
  FolderInput,
  FolderItem,
  PersonalNote,
  PersonalNoteInput,
  PlannerTask,
  PlannerTaskInput,
  CalendarEvent,
  CalendarEventInput,
  Reminder,
  ReminderInput,
  SavedSearch,
  SavedSearchInput,
  AlertRule,
  AlertRuleInput,
  Watchlist,
  WatchlistInput,
  Notification,
  NotificationPatch,
  SearchHistoryEntry,
  Comparison,
  ComparisonInput,
  PersonalStatus,
  TaskPriority,
  TaskStatus,
  Importance,
  EventKind,
  ReminderType,
  WatchlistType,
  AlertFrequency,
  AlertChannel,
  AlertEvent,
  ReadAllResponse,
  ClearHistoryResponse,
} from "@/lib/workspace-types";
import type {
  SavedOpportunity,
  SavedOpportunityInput,
  SavedOpportunityPatch,
  SavedConference,
  SavedConferenceInput,
  SavedConferencePatch,
  Folder,
  FolderInput,
  FolderItem,
  PersonalNote,
  PersonalNoteInput,
  PlannerTask,
  PlannerTaskInput,
  CalendarEvent,
  CalendarEventInput,
  Reminder,
  ReminderInput,
  SavedSearch,
  SavedSearchInput,
  AlertRule,
  AlertRuleInput,
  Watchlist,
  WatchlistInput,
  Notification,
  NotificationPatch,
  SearchHistoryEntry,
  Comparison,
  ComparisonInput,
  ReadAllResponse,
  ClearHistoryResponse,
} from "@/lib/workspace-types";

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

// Access token is kept in memory only for the lifetime of the page. It is
// never written to localStorage/sessionStorage, limiting XSS token theft.
let accessToken: string | null = null;
let refreshHandler: (() => Promise<string | null>) | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

/** Registered by the auth provider so expired access tokens can be refreshed. */
export function setRefreshHandler(handler: (() => Promise<string | null>) | null) {
  refreshHandler = handler;
}

// Only relative API paths are accepted so the bearer token can never be sent
// to an arbitrary host.
function resolveApiUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new ApiError("API path must be a relative path.", 0, "INVALID_PATH");
  }
  return `${API_BASE_URL}${path}`;
}

async function sendRequest(
  path: string,
  options: RequestOptions,
  authToken: string | null,
): Promise<Response> {
  const { method = "GET", body, signal, headers = {} } = options;
  const url = resolveApiUrl(path);
  try {
    return await fetch(url, {
      method,
      signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(
      "Network error: the PajouhNama API is unreachable.",
      0,
      "NETWORK_ERROR",
    );
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const authToken = options.token === undefined ? accessToken : options.token;
  let response = await sendRequest(path, options, authToken);

  // Expired access token: refresh once and replay the request.
  if (response.status === 401 && authToken && refreshHandler) {
    const fresh = await refreshHandler();
    if (fresh) response = await sendRequest(path, options, fresh);
  }

  const text = await response.text();
  let payload: unknown = undefined;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = undefined;
    }
  }

  if (!response.ok) {
    const errorBody = (payload ?? {}) as ApiErrorBody;
    const envelope = errorBody.error;
    const fieldMessage = Object.entries(errorBody)
      .filter(([key]) => !["error", "detail", "code", "retry_after"].includes(key))
      .map(([key, value]) => {
        const text = Array.isArray(value) ? value.join(" ") : String(value);
        return key === "non_field_errors" ? text : `${key}: ${text}`;
      })
      .join(" · ");
    throw new ApiError(
      envelope?.message ||
        errorBody.detail ||
        fieldMessage ||
        `Request failed with status ${response.status}`,
      response.status,
      envelope?.code ||
        (typeof errorBody.code === "string" ? errorBody.code : "API_ERROR"),
      envelope?.details ?? errorBody,
      envelope?.request_id,
    );
  }

  return payload as T;
}

export function buildQuery(
  params: Record<
    string,
    string | number | boolean | string[] | undefined | null
  >,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) if (item !== "") search.append(key, item);
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

type QueryParams = Record<
  string,
  string | number | boolean | string[] | undefined | null
>;

export type WorkspaceResource =
  | "saved-opportunities"
  | "saved-conferences"
  | "folders"
  | "folder-items"
  | "notes"
  | "tasks"
  | "reminders"
  | "saved-searches"
  | "alert-rules"
  | "watchlists"
  | "comparisons"
  | "recommendation-feedback"
  | "notifications"
  | "history"
  | "calendar";

/**
 * R07: workspace resources are fully typed (see workspace-types.ts). Create
 * payloads are the exact Input contracts; updates are partial. `void` create
 * bodies are not allowed — every POST sends a typed payload.
 */
function workspaceResource<T, C, P = Partial<C>>(name: WorkspaceResource) {
  return {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<T>>(`/me/${name}/${buildQuery(params)}`),
    get: (id: number | string) => apiRequest<T>(`/me/${name}/${id}/`),
    create: (body: C) =>
      apiRequest<T>(`/me/${name}/`, { method: "POST", body }),
    update: (id: number | string, body: P, method: "PATCH" | "PUT" = "PATCH") =>
      apiRequest<T>(`/me/${name}/${id}/`, { method, body }),
    remove: (id: number | string) =>
      apiRequest<void>(`/me/${name}/${id}/`, { method: "DELETE" }),
  };
}

export const api = {
  opportunities: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<OpportunityListItem>>(
        `/opportunities/${buildQuery(params)}`,
      ),
    detail: (id: string) =>
      apiRequest<OpportunityDetail>(`/opportunities/${id}/`),
    facets: (params: QueryParams = {}) =>
      apiRequest<FacetsResponse>(
        `/opportunities-facets/${buildQuery(params)}`,
      ),
  },
  needs: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<ResearchNeed>>(`/needs/${buildQuery(params)}`),
    detail: (id: string) => apiRequest<ResearchNeed>(`/needs/${id}/`),
  },
  programs: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<ResearchProgram>>(`/programs/${buildQuery(params)}`),
    detail: (id: string) => apiRequest<ResearchProgram>(`/programs/${id}/`),
  },
  organizations: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<Organization>>(`/organizations/${buildQuery(params)}`),
    detail: (id: string) => apiRequest<Organization>(`/organizations/${id}/`),
  },
  countries: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<Country>>(`/countries/${buildQuery(params)}`),
  },
  disciplines: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<Discipline>>(`/disciplines/${buildQuery(params)}`),
  },
  sources: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<Source>>(`/sources/${buildQuery(params)}`),
  },
  conferences: {
    list: (params: QueryParams = {}) =>
      apiRequest<Paginated<ConferenceListItem>>(
        `/conferences/${buildQuery(params)}`,
      ),
    detail: (id: string) =>
      apiRequest<ConferenceDetail>(`/conferences/${id}/`),
    facets: (params: QueryParams = {}) =>
      apiRequest<FacetsResponse>(`/conferences/facets/${buildQuery(params)}`),
    calendar: (params: QueryParams = {}) =>
      apiRequest<ConferenceCalendarResponse>(
        `/conferences/calendar/${buildQuery(params)}`,
      ),
    /** Public ICS export URL; usable as a direct link without auth. */
    icsUrl: (id: string) => `${API_BASE_URL}/conferences/${id}/ics/`,
  },
  search: {
    query: (params: QueryParams) =>
      apiRequest<SearchResponse>(`/search/${buildQuery(params)}`),
    suggestions: (params: QueryParams, options: { signal?: AbortSignal } = {}) =>
      apiRequest<SearchSuggestionsResponse>(
        `/search/suggestions/${buildQuery(params)}`,
        { signal: options.signal },
      ),
    facets: (params: QueryParams) =>
      apiRequest<FacetsResponse>(`/search/facets/${buildQuery(params)}`),
  },
  eligibility: {
    check: (opportunity_id: string, user_context: Record<string, unknown>) =>
      apiRequest<EligibilityResponse>("/eligibility/check/", {
        method: "POST",
        body: { opportunity_id, user_context },
      }),
  },
  auth: {
    register: (body: {
      username: string;
      email: string;
      password: string;
      first_name?: string;
      last_name?: string;
      phone_number?: string;
    }) =>
      apiRequest<{ id: number; username: string; message: string }>(
        "/auth/register/",
        { method: "POST", body, token: null },
      ),
    login: (email: string, password: string) =>
      apiRequest<AuthTokens>("/auth/login/", {
        method: "POST",
        body: { email, password },
        token: null,
      }),
    refresh: (refresh: string) =>
      apiRequest<{ access: string; refresh?: string }>("/auth/refresh/", {
        method: "POST",
        body: { refresh },
        token: null,
      }),
    me: () => apiRequest<AuthUser>("/auth/me/"),
    logout: (refresh: string) =>
      apiRequest<unknown>("/auth/logout/", { method: "POST", body: { refresh } }),
    logoutAll: () =>
      apiRequest<unknown>("/auth/logout-all/", { method: "POST" }),
    otpRequest: (body: {
      channel: "email" | "sms";
      purpose: "login" | "verify_email" | "verify_phone";
      identifier?: string;
    }) =>
      apiRequest<{ detail?: string; expires_in?: number; retry_after?: number }>(
        "/auth/otp/request/",
        { method: "POST", body, token: null },
      ),
    otpVerify: (body: {
      channel: "email" | "sms";
      purpose: "login" | "verify_email" | "verify_phone";
      identifier?: string;
      code: string;
    }) =>
      apiRequest<AuthTokens & { detail?: string }>("/auth/otp/verify/", {
        method: "POST",
        body,
        token: null,
      }),
    passwordReset: (email: string) =>
      apiRequest<{ detail: string }>("/auth/password-reset/", {
        method: "POST",
        body: { email },
        token: null,
      }),
    passwordResetConfirm: (body: {
      uid: string;
      token: string;
      new_password: string;
    }) =>
      apiRequest<{ detail: string }>("/auth/password-reset/confirm/", {
        method: "POST",
        body,
        token: null,
      }),
    verifyEmail: (body: { uid: string; token: string }) =>
      apiRequest<{ detail: string }>("/auth/verify-email/", {
        method: "POST",
        body,
        token: null,
      }),
    verifyEmailResend: () =>
      apiRequest<{ detail: string }>("/auth/verify-email/resend/", {
        method: "POST",
      }),
    changePassword: (current_password: string, new_password: string) =>
      apiRequest<{ detail: string }>("/auth/change-password/", {
        method: "POST",
        body: { current_password, new_password },
      }),
    sessions: () =>
      apiRequest<{
        count: number;
        results: Array<{
          id: string;
          created_at: string;
          expires_at: string;
          revoked: boolean;
          is_current: boolean;
        }>;
      }>("/auth/sessions/"),
    revokeSession: (jti: string) =>
      apiRequest<{ detail: string }>(`/auth/sessions/${jti}/`, {
        method: "DELETE",
      }),
  },
  me: {
    savedOpportunities: workspaceResource<
      SavedOpportunity,
      SavedOpportunityInput,
      SavedOpportunityPatch
    >("saved-opportunities"),
    savedConferences: workspaceResource<
      SavedConference,
      SavedConferenceInput,
      SavedConferencePatch
    >("saved-conferences"),
    folders: workspaceResource<Folder, FolderInput>("folders"),
    folderItems: workspaceResource<
      FolderItem,
      { folder: string; opportunity?: string; conference?: string }
    >("folder-items"),
    notes: workspaceResource<PersonalNote, PersonalNoteInput>("notes"),
    tasks: workspaceResource<PlannerTask, PlannerTaskInput>("tasks"),
    reminders: workspaceResource<Reminder, ReminderInput>("reminders"),
    savedSearches: workspaceResource<SavedSearch, SavedSearchInput>("saved-searches"),
    alertRules: workspaceResource<AlertRule, AlertRuleInput>("alert-rules"),
    watchlists: workspaceResource<Watchlist, WatchlistInput>("watchlists"),
    comparisons: workspaceResource<Comparison, ComparisonInput>("comparisons"),
    notifications: workspaceResource<Notification, never, NotificationPatch>(
      "notifications",
    ),
    history: workspaceResource<SearchHistoryEntry, never>("history"),
    calendar: workspaceResource<CalendarEvent, CalendarEventInput>("calendar"),
    /** POST /me/notifications/read-all/ — mark every notification read. */
    notificationsReadAll: () =>
      apiRequest<ReadAllResponse>("/me/notifications/read-all/", {
        method: "POST",
      }),
    /** DELETE /me/history/clear/ — remove the whole search history. */
    clearHistory: () =>
      apiRequest<ClearHistoryResponse>("/me/history/clear/", { method: "DELETE" }),
    /** GET /me/calendar/export/ — authenticated ICS download. */
    calendarExport: async (): Promise<Blob> => {
      const token = accessToken;
      const response = await sendRequest("/me/calendar/export/", {}, token);
      if (!response.ok) {
        throw new ApiError(
          "Calendar export failed.",
          response.status,
          "EXPORT_FAILED",
        );
      }
      return response.blob();
    },
    profile: () =>
      apiRequest<Record<string, unknown> & { id?: number }>("/me/profile/"),
    updateProfile: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>("/me/profile/", {
        method: "PATCH",
        body,
      }),
    preferences: () => apiRequest<Record<string, unknown>>("/me/preferences/"),
    updatePreferences: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>("/me/preferences/", {
        method: "PATCH",
        body,
      }),
    exportData: (output: "json" | "csv" | "ics" = "json") =>
      apiRequest<unknown>(`/me/export/${buildQuery({ output })}`),
    exportFile: async (output: "json" | "csv" | "ics" = "json") => {
      let token = accessToken;
      let response = await sendRequest(`/me/export/${buildQuery({ output })}`, {}, token);
      if (response.status === 401 && token && refreshHandler) {
        const fresh = await refreshHandler();
        if (fresh) {
          token = fresh;
          response = await sendRequest(`/me/export/${buildQuery({ output })}`, {}, fresh);
        }
      }
      if (!response.ok) {
        throw new ApiError("Export failed.", response.status, "EXPORT_FAILED");
      }
      const filename =
        output === "csv"
          ? "pajouhnama-export.zip"
          : output === "ics"
            ? "pajouhnama-calendar.ics"
            : "pajouhnama-export.json";
      return { blob: await response.blob(), filename };
    },
    importData: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>("/me/import/", {
        method: "POST",
        body,
      }),
    importLegacy: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>("/me/import/legacy/", {
        method: "POST",
        body,
      }),
    dataDeletion: (reason = "") =>
      apiRequest<Record<string, unknown>>("/me/data-deletion/", {
        method: "POST",
        body: { reason },
      }),
  },
  submissions: {
    suggest: (body: Record<string, unknown>) =>
      apiRequest<{ tracking_id: string }>(
        "/submissions/opportunity-suggestions/",
        { method: "POST", body, token: null },
      ),
    suggestionStatus: (trackingId: string) =>
      apiRequest<Record<string, unknown>>(
        `/submissions/${encodeURIComponent(trackingId)}/`,
        { token: null },
      ),
    suggestRecord: (body: Record<string, unknown>) =>
      apiRequest<{ tracking_id: string }>(
        "/submissions/record-suggestions/",
        { method: "POST", body, token: null },
      ),
    recordSuggestionStatus: (trackingId: string) =>
      apiRequest<Record<string, unknown>>(
        `/submissions/record-suggestions/${encodeURIComponent(trackingId)}/`,
        { token: null },
      ),
    correction: (body: Record<string, unknown>) =>
      apiRequest<{ tracking_id: string }>("/corrections/", {
        method: "POST",
        body,
        token: null,
      }),
    correctionStatus: (trackingId: string) =>
      apiRequest<Record<string, unknown>>(
        `/corrections/${encodeURIComponent(trackingId)}/`,
        { token: null },
      ),
    contact: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>("/contact/", {
        method: "POST",
        body,
        token: null,
      }),
  },
  editorial: {
    opportunities: {
      list: (params: QueryParams = {}) =>
        apiRequest<Paginated<OpportunityListItem>>(
          `/editorial/opportunities/${buildQuery(params)}`,
        ),
      get: (id: string) =>
        apiRequest<OpportunityDetail & { version?: number }>(
          `/editorial/opportunities/${id}/`,
        ),
      create: (body: unknown) =>
        apiRequest<OpportunityDetail>("/editorial/opportunities/", {
          method: "POST",
          body,
        }),
      update: (id: string, body: unknown, version?: number) =>
        apiRequest<OpportunityDetail>(`/editorial/opportunities/${id}/`, {
          method: "PATCH",
          body,
          headers: version !== undefined ? { "If-Match": String(version) } : {},
        }),
      action: (id: string, action: string, body: unknown = {}) =>
        apiRequest<OpportunityDetail>(
          `/editorial/opportunities/${id}/${action}/`,
          { method: "POST", body },
        ),
      revisions: (id: string) =>
        apiRequest<Paginated<Record<string, unknown>>>(
          `/editorial/opportunities/${id}/revisions/`,
        ),
      createRevision: (id: string, payload: unknown) =>
        apiRequest<Record<string, unknown>>(
          `/editorial/opportunities/${id}/revisions/`,
          { method: "POST", body: { payload } },
        ),
      reviewRevision: (id: string, revisionId: string, review_status: string) =>
        apiRequest<Record<string, unknown>>(
          `/editorial/opportunities/${id}/revisions/${revisionId}/review/`,
          { method: "POST", body: { review_status } },
        ),
      publishRevision: (id: string, revisionId: string, base_version?: number) =>
        apiRequest<Record<string, unknown>>(
          `/editorial/opportunities/${id}/revisions/${revisionId}/publish/`,
          { method: "POST", body: { base_version } },
        ),
    },
    importOpportunities: (body: unknown) =>
      apiRequest<Record<string, unknown>>("/editorial/import/opportunities/", {
        method: "POST",
        body,
      }),
    importBatches: () =>
      apiRequest<Paginated<Record<string, unknown>>>("/editorial/import/batches/"),
    rollbackBatch: (batchId: string) =>
      apiRequest<Record<string, unknown>>(
        `/editorial/import/batches/${batchId}/rollback/`,
        { method: "POST" },
      ),
    submissions: () =>
      apiRequest<Paginated<Record<string, unknown>>>("/editorial/submissions/"),
    corrections: () =>
      apiRequest<Paginated<Record<string, unknown>>>("/editorial/corrections/"),
    auditLogs: () =>
      apiRequest<Paginated<Record<string, unknown>>>("/editorial/audit-logs/"),
    adminUsers: () =>
      apiRequest<Paginated<Record<string, unknown>>>("/admin/users/"),
  },
};

/** Some endpoints return a plain array, others a paginated envelope. */
export function listResults<T>(data: Paginated<T> | T[] | null | undefined): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : data.results ?? [];
}

export function listCount<T>(data: Paginated<T> | T[] | null | undefined): number {
  if (!data) return 0;
  return Array.isArray(data) ? data.length : data.count;
}

export function conferenceTitle(
  conf: { title_fa?: string; title_en?: string; title_localized?: { fa?: string; en?: string } },
  lang: string,
): string {
  const key = lang === "en" ? "en" : "fa";
  return (
    conf.title_localized?.[key] ||
    (lang === "en" ? conf.title_en || conf.title_fa : conf.title_fa || conf.title_en) ||
    "—"
  );
}

export function localizeTitle(  item: { original_title?: string; localized_titles?: LocalizedTitles },
  lang: string,
): string {
  return (
    item.localized_titles?.[lang] ||
    item.localized_titles?.fa ||
    item.localized_titles?.en ||
    item.original_title ||
    "—"
  );
}

export function localizedName(
  item: { name?: string; name_fa?: string; name_en?: string; localized_names?: LocalizedTitles; original_name?: string },
  lang: string,
): string {
  return (
    item.localized_names?.[lang] ||
    (lang === "en" ? item.name_en : item.name_fa) ||
    item.name ||
    item.original_name ||
    "—"
  );
}
