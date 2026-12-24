import type {
  AlertChannel,
  AlertEvent,
  AlertFrequency,
  EventKind,
  Importance,
  PersonalStatus,
  ReminderType,
  TaskPriority,
  TaskStatus,
  WatchlistType,
} from "@/lib/workspace-types";

/**
 * R07 bilingual label maps for every workspace choice field. Values mirror
 * common/choices.py exactly; each entry is "فارسی|English".
 */

export const PERSONAL_STATUS_LABELS: Record<PersonalStatus, string> = {
  saved: "ذخیره‌شده|Saved",
  reviewing: "در حال بررسی|Reviewing",
  needs_clarification: "نیاز به شفاف‌سازی|Needs clarification",
  preparing: "در حال آماده‌سازی|Preparing",
  ready_to_submit: "آماده ارسال|Ready to submit",
  submitted: "ارسال‌شده|Submitted",
  awaiting_result: "در انتظار نتیجه|Awaiting result",
  accepted: "پذیرفته‌شده|Accepted",
  rejected: "رد‌شده|Rejected",
  withdrawn: "منصرف‌شده|Withdrawn",
  outcome_received: "نتیجه دریافت شد|Outcome received",
  personal_archive: "آرشیو شخصی|Personal archive",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "در انتظار|Pending",
  in_progress: "در جریان|In progress",
  completed: "انجام‌شده|Completed",
  cancelled: "لغوشده|Cancelled",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "کم|Low",
  normal: "معمولی|Normal",
  high: "زیاد|High",
  urgent: "فوری|Urgent",
};

export const IMPORTANCE_LABELS: Record<Importance, string> = {
  low: "کم|Low",
  normal: "معمولی|Normal",
  high: "زیاد|High",
  urgent: "فوری|Urgent",
};

export const EVENT_KIND_LABELS: Record<EventKind, string> = {
  official_deadline: "مهلت رسمی|Official deadline",
  personal_deadline: "مهلت شخصی|Personal deadline",
  research_task: "وظیفه پژوهشی|Research task",
  personal_reminder: "یادآور شخصی|Personal reminder",
  internal_university_deadline: "مهلت داخلی دانشگاه|Internal university deadline",
  conference_deadline: "مهلت همایش|Conference deadline",
  conference_event: "رویداد همایش|Conference event",
};

export const REMINDER_TYPE_LABELS: Record<ReminderType, string> = {
  same_day: "همان روز|Same day",
  one_day_before: "یک روز قبل|One day before",
  three_days_before: "سه روز قبل|Three days before",
  one_week_before: "یک هفته قبل|One week before",
  two_weeks_before: "دو هفته قبل|Two weeks before",
  one_month_before: "یک ماه قبل|One month before",
  custom: "سفارشی|Custom",
};

export const WATCHLIST_TYPE_LABELS: Record<WatchlistType, string> = {
  organization: "سازمان|Organization",
  discipline: "حوزه علمی|Discipline",
  country: "کشور|Country",
  program: "برنامه حمایتی|Support program",
};

export const ALERT_FREQUENCY_LABELS: Record<AlertFrequency, string> = {
  immediate: "بی‌درنگ|Immediate",
  daily: "روزانه|Daily",
  weekly: "هفتگی|Weekly",
  monthly: "ماهانه|Monthly",
  important_only: "فقط تغییرات مهم|Important changes only",
};

export const ALERT_CHANNEL_LABELS: Record<AlertChannel, string> = {
  in_app: "درون‌برنامه‌ای|In-app",
  email: "ایمیل|Email",
  digest: "خلاصه دوره‌ای|Digest",
};

export const ALERT_EVENT_LABELS: Record<AlertEvent, string> = {
  new_opportunity: "فرصت جدید|New opportunity",
  extension: "تمدید|Extension",
  deadline_changed: "تغییر مهلت|Deadline changed",
  funding_changed: "تغییر بودجه|Funding changed",
  eligibility_changed: "تغییر شرایط|Eligibility changed",
  documents_changed: "تغییر مدارک|Documents changed",
  suspended: "تعلیق|Suspended",
  cancelled: "لغو|Cancelled",
  reopened: "بازگشایی|Reopened",
  new_round: "دور جدید|New round",
  upcoming_deadline: "مهلت نزدیک|Upcoming deadline",
};

export function choiceLabel(
  map: Record<string, string>,
  value: string | null | undefined,
  en: boolean,
): string {
  if (!value) return "—";
  const entry = map[value];
  if (!entry) return value;
  return en ? entry.split("|")[1] ?? entry : entry.split("|")[0];
}
