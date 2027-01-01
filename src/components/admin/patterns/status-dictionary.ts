/**
 * Bilingual status dictionary for the Gitira admin panel.
 *
 * Values mirror the real backend choices:
 * `common/choices.py` (PublicationStatus, ValidityStatus, SourceStatus,
 * IndexVerificationStatus), the editorial review workflow
 * (`reviewed`, `approved`, `rejected`, `needs_revision`), revision statuses and
 * `audit/models.py` ImportBatch statuses. Unknown values fall back to the raw
 * value so no information is invented.
 */

export type StatusTone = "primary" | "secondary" | "success" | "warning" | "info" | "destructive" | "outline";

type Entry = { tone: StatusTone; en: string; fa: string };

const STATUS: Record<string, Entry> = {
  draft: { tone: "secondary", en: "Draft", fa: "پیش‌نویس" },
  pending: { tone: "warning", en: "Pending", fa: "در انتظار" },
  pending_review: { tone: "warning", en: "Pending review", fa: "در انتظار بررسی" },
  needs_revision: { tone: "warning", en: "Needs revision", fa: "نیاز به اصلاح" },
  needs_review: { tone: "warning", en: "Needs review", fa: "نیازمند بررسی" },
  reviewed: { tone: "info", en: "Reviewed", fa: "بررسی‌شده" },
  approved: { tone: "success", en: "Approved", fa: "تأییدشده" },
  published: { tone: "success", en: "Published", fa: "منتشرشده" },
  rejected: { tone: "destructive", en: "Rejected", fa: "ردشده" },
  withdrawn: { tone: "outline", en: "Withdrawn", fa: "بازپس‌گرفته‌شده" },
  archived: { tone: "outline", en: "Archived", fa: "بایگانی‌شده" },

  preview: { tone: "info", en: "Preview", fa: "پیش‌نمایش" },
  applied: { tone: "success", en: "Applied", fa: "اعمال‌شده" },
  failed: { tone: "destructive", en: "Failed", fa: "ناموفق" },
  rolled_back: { tone: "outline", en: "Rolled back", fa: "بازگردانده‌شده" },

  organizer_claim: { tone: "warning", en: "Organizer claim", fa: "ادعای برگزارکننده" },
  independently_verified: { tone: "success", en: "Independently verified", fa: "تأیید مستقل" },
  verified: { tone: "success", en: "Verified", fa: "تأییدشده" },
  conflicting: { tone: "destructive", en: "Conflicting", fa: "متناقض" },
  outdated: { tone: "warning", en: "Outdated", fa: "قدیمی" },
  unknown: { tone: "outline", en: "Unknown", fa: "نامشخص" },

  candidate: { tone: "warning", en: "Candidate", fa: "پیشنهادی" },
  active: { tone: "success", en: "Active", fa: "فعال" },
  inactive: { tone: "outline", en: "Inactive", fa: "غیرفعال" },
  revoked: { tone: "destructive", en: "Revoked", fa: "باطل‌شده" },
  current: { tone: "primary", en: "Current session", fa: "نشست جاری" },

  eligible: { tone: "success", en: "Can proceed", fa: "مجاز" },
  updated: { tone: "success", en: "Updated", fa: "انجام شد" },
  unchanged: { tone: "outline", en: "Unchanged", fa: "بدون تغییر" },
  forbidden: { tone: "destructive", en: "Not permitted", fa: "غیرمجاز" },
  not_found: { tone: "outline", en: "Not found", fa: "یافت نشد" },
  error: { tone: "destructive", en: "Failed", fa: "ناموفق" },
};

export function statusLabel(value: string, en: boolean): string {
  const entry = STATUS[value];
  if (!entry) return value;
  return en ? entry.en : entry.fa;
}

export function statusTone(value: string): StatusTone {
  return STATUS[value]?.tone ?? "outline";
}
