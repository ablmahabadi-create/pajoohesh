/**
 * R07 — precise TypeScript contracts for the Gitira workspace APIs.
 *
 * Source of truth: `gitira-backend/workspace/models.py`,
 * `workspace/serializers.py` and `workspace/api_urls.py`. Every resource the
 * frontend consumes under `/api/v1/me/` has an exact type here; generic
 * `Record<string, unknown>` payloads are not used for workspace operations.
 *
 * IDs: `UserOpportunityState` and `SearchHistory` use Django integer pks;
 * every other workspace model uses UUID pks. `opportunity` references are the
 * public Opportunity UUID (string).
 */

/** common.choices.PersonalStatus */
export const PERSONAL_STATUSES = [
  "saved",
  "reviewing",
  "needs_clarification",
  "preparing",
  "ready_to_submit",
  "submitted",
  "awaiting_result",
  "accepted",
  "rejected",
  "withdrawn",
  "outcome_received",
  "personal_archive",
] as const;
export type PersonalStatus = (typeof PERSONAL_STATUSES)[number];

/** common.choices.TaskPriority */
export const TASK_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** common.choices.TaskStatus */
export const TASK_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** common.choices.Importance */
export const IMPORTANCE_LEVELS = ["low", "normal", "high", "urgent"] as const;
export type Importance = (typeof IMPORTANCE_LEVELS)[number];

/** workspace.CalendarEvent.EVENT_KIND_CHOICES */
export const EVENT_KINDS = [
  "official_deadline",
  "personal_deadline",
  "research_task",
  "personal_reminder",
  "internal_university_deadline",
  "conference_deadline",
  "conference_event",
] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

/** common.choices.ReminderType */
export const REMINDER_TYPES = [
  "same_day",
  "one_day_before",
  "three_days_before",
  "one_week_before",
  "two_weeks_before",
  "one_month_before",
  "custom",
] as const;
export type ReminderType = (typeof REMINDER_TYPES)[number];

/** common.choices.WatchlistType */
export const WATCHLIST_TYPES = [
  "organization",
  "discipline",
  "country",
  "program",
] as const;
export type WatchlistType = (typeof WATCHLIST_TYPES)[number];

/** common.choices.AlertFrequency */
export const ALERT_FREQUENCIES = [
  "immediate",
  "daily",
  "weekly",
  "monthly",
  "important_only",
] as const;
export type AlertFrequency = (typeof ALERT_FREQUENCIES)[number];

/** common.choices.NotificationChannel */
export const ALERT_CHANNELS = ["in_app", "email", "digest"] as const;
export type AlertChannel = (typeof ALERT_CHANNELS)[number];

/** common.choices.AlertEvent */
export const ALERT_EVENTS = [
  "new_opportunity",
  "extension",
  "deadline_changed",
  "funding_changed",
  "eligibility_changed",
  "documents_changed",
  "suspended",
  "cancelled",
  "reopened",
  "new_round",
  "upcoming_deadline",
] as const;
export type AlertEvent = (typeof ALERT_EVENTS)[number];

/** GET/POST/PATCH /me/saved-opportunities/ — workspace.UserOpportunityState */
export type SavedOpportunity = {
  id: number;
  user: number;
  /** Opportunity UUID (string in JSON). */
  opportunity: string;
  /** Read-only convenience field from Opportunity.original_title. */
  opportunity_title: string;
  is_saved: boolean;
  is_compared: boolean;
  personal_status: PersonalStatus;
  personal_notes: string;
  next_action: string;
  internal_deadline: string | null;
  user_reported_submission_date: string | null;
  user_reported_outcome: string;
  viewed_at: string | null;
  last_viewed_at: string | null;
  saved_at: string | null;
  personal_tags: string[];
  created_at: string;
  updated_at: string;
};

export type SavedOpportunityInput = {
  opportunity: string;
  personal_status?: PersonalStatus;
  personal_notes?: string;
  next_action?: string;
  internal_deadline?: string | null;
  user_reported_submission_date?: string | null;
  user_reported_outcome?: string;
  personal_tags?: string[];
  is_compared?: boolean;
};

export type SavedOpportunityPatch = Partial<SavedOpportunityInput>;

/** R08: GET/POST/PATCH /me/saved-conferences/ — workspace.UserConferenceState */
export type SavedConference = {
  id: number;
  user: number;
  conference: string;
  conference_title: string;
  conference_title_fa: string;
  conference_title_en: string;
  conference_slug: string;
  is_saved: boolean;
  personal_status: PersonalStatus;
  personal_notes: string;
  next_action: string;
  internal_deadline: string | null;
  saved_at: string | null;
  personal_tags: string[];
  created_at: string;
  updated_at: string;
};

export type SavedConferenceInput = {
  conference: string;
  personal_status?: PersonalStatus;
  personal_notes?: string;
  next_action?: string;
  internal_deadline?: string | null;
  personal_tags?: string[];
};

export type SavedConferencePatch = Partial<SavedConferenceInput>;

/** GET/POST/PATCH /me/folders/ — workspace.Folder (UUID pk) */
export type Folder = {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
  item_count: number;
};

export type FolderInput = {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
};

/** GET/POST/PATCH /me/folder-items/ — workspace.FolderItem (UUID pk) */
export type FolderItem = {
  id: string;
  folder: string;
  opportunity: string | null;
  /** R08: conferences can also be stored in folders. */
  conference: string | null;
  created_at: string;
};

/** GET/POST/PATCH /me/notes/ — workspace.PersonalNote (UUID pk) */
export type PersonalNote = {
  id: string;
  user: number;
  opportunity: string | null;
  conference: string | null;
  title: string;
  body: string;
  tag: string;
  importance: Importance;
  next_action: string;
  created_at: string;
  updated_at: string;
};

export type PersonalNoteInput = {
  title: string;
  body?: string;
  tag?: string;
  importance?: Importance;
  next_action?: string;
  opportunity?: string | null;
  conference?: string | null;
};

/** GET/POST/PATCH /me/tasks/ — workspace.PlannerTask (UUID pk) */
export type PlannerTask = {
  id: string;
  user: number;
  opportunity: string | null;
  conference: string | null;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  reminder_date: string | null;
  notes: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PlannerTaskInput = {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string | null;
  reminder_date?: string | null;
  notes?: string;
  opportunity?: string | null;
  conference?: string | null;
};

/** GET/POST/PATCH /me/calendar/ — workspace.CalendarEvent (UUID pk) */
export type CalendarEvent = {
  id: string;
  user: number;
  opportunity: string | null;
  conference: string | null;
  task: string | null;
  event_kind: EventKind;
  title: string;
  description: string;
  start: string;
  end: string | null;
  all_day: boolean;
  timezone: string;
  source_event_key: string;
  created_at: string;
  updated_at: string;
};

export type CalendarEventInput = {
  event_kind: EventKind;
  title: string;
  description?: string;
  start: string;
  end?: string | null;
  all_day?: boolean;
  timezone?: string;
  opportunity?: string | null;
  conference?: string | null;
};

/** GET/POST/PATCH /me/reminders/ — workspace.Reminder (UUID pk) */
export type Reminder = {
  id: string;
  user: number;
  opportunity: string | null;
  conference: string | null;
  calendar_event: string | null;
  reminder_type: ReminderType;
  custom_offset_minutes: number | null;
  remind_at: string;
  reference_deadline: string | null;
  is_manual: boolean;
  is_active: boolean;
  is_cancelled: boolean;
  deduplication_key: string;
  notes: string;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ReminderInput = {
  remind_at: string;
  reminder_type?: ReminderType;
  custom_offset_minutes?: number | null;
  reference_deadline?: string | null;
  is_manual?: boolean;
  is_active?: boolean;
  notes?: string;
  opportunity?: string | null;
  conference?: string | null;
  calendar_event?: string | null;
};

/** GET/POST/PATCH /me/saved-searches/ — workspace.SavedSearch (UUID pk) */
export type SavedSearch = {
  id: string;
  name: string;
  description: string;
  query: string;
  filters: Record<string, unknown>;
  collection_type: string;
  sorting: string;
  language: string;
  geographic_scope: Record<string, unknown>;
  last_executed_at: string | null;
  last_result_count: number | null;
  alert_settings: Record<string, unknown>;
  is_active: boolean;
  public_share_token: string;
  created_at: string;
  updated_at: string;
};

export type SavedSearchInput = {
  name: string;
  description?: string;
  query?: string;
  filters?: Record<string, unknown>;
  collection_type?: string;
  sorting?: string;
  language?: string;
  alert_settings?: Record<string, unknown>;
  is_active?: boolean;
};

/** GET/POST/PATCH /me/alert-rules/ — workspace.AlertRule (UUID pk) */
export type AlertRule = {
  id: string;
  saved_search: string | null;
  event_types: AlertEvent[];
  frequency: AlertFrequency;
  channel: AlertChannel;
  language: string;
  is_active: boolean;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AlertRuleInput = {
  saved_search?: string | null;
  event_types?: AlertEvent[];
  frequency?: AlertFrequency;
  channel?: AlertChannel;
  language?: string;
  is_active?: boolean;
};

/** GET/POST/PATCH /me/watchlists/ — workspace.Watchlist (UUID pk) */
export type Watchlist = {
  id: string;
  watch_type: WatchlistType;
  organization: number | null;
  discipline: number | null;
  country: number | null;
  program: number | null;
  notify: boolean;
  created_at: string;
  updated_at: string;
};

export type WatchlistInput = {
  watch_type: WatchlistType;
  organization?: number | null;
  discipline?: number | null;
  country?: number | null;
  program?: number | null;
  notify?: boolean;
};

/** GET /me/notifications/ — workspace.Notification (UUID pk, update = read_at only) */
export type Notification = {
  id: string;
  title: string;
  description: string;
  event_type: AlertEvent;
  opportunity: string | null;
  saved_search: string | null;
  occurred_at: string;
  read_at: string | null;
  importance: Importance;
  previous_value: unknown;
  new_value: unknown;
  action_url: string;
  deduplication_key: string;
  created_at: string;
  updated_at: string;
};

/** PATCH /me/notifications/{id}/ — the backend rejects every other field. */
export type NotificationPatch = { read_at: string | null };

/** GET /me/history/ — workspace.SearchHistory (integer pk, list + clear only) */
export type SearchHistoryEntry = {
  id: number;
  query: string;
  filters: Record<string, unknown>;
  collection_type: string;
  searched_at: string;
  result_count: number;
};

/** GET/POST/PATCH/DELETE /me/comparisons/ — workspace.ComparisonState (UUID pk) */
export type Comparison = {
  id: string;
  name: string;
  /** Opportunity UUIDs; the backend allows at most three. */
  opportunities: string[];
  created_at: string;
  updated_at: string;
};

export type ComparisonInput = {
  name?: string;
  opportunities: string[];
};

/** POST /me/notifications/read-all/ */
export type ReadAllResponse = { updated: number };

/** DELETE /me/history/clear/ */
export type ClearHistoryResponse = { deleted: number };
