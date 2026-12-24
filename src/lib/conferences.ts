import { tr } from "@/app/catalog";
import type { ConferenceListItem } from "@/lib/api";

/** R08 bilingual label maps for conference choice values (fa|en). */
export const CONFERENCE_EVENT_TYPES: Record<string, string> = {
  conference: "همایش|Conference",
  congress: "کنگره|Congress",
  symposium: "سمپوزیوم|Symposium",
  workshop: "کارگاه|Workshop",
  seminar: "سمینار|Seminar",
  forum: "انجمن/مجمع|Forum",
  colloquium: "گفتار علمی|Colloquium",
  other: "سایر|Other",
};

export const CONFERENCE_SCOPES: Record<string, string> = {
  national: "ملی|National",
  international: "بین‌المللی|International",
};

export const ATTENDANCE_MODES: Record<string, string> = {
  in_person: "حضوری|In person",
  online: "آنلاین|Online",
  hybrid: "ترکیبی|Hybrid",
};

export const PAPER_STATUSES: Record<string, string> = {
  open: "پذیرش مقاله باز|Accepting papers",
  upcoming: "پذیرش به‌زودی|Acceptance upcoming",
  closed: "پذیرش بسته|Acceptance closed",
  unknown: "نامشخص|Unknown",
};

export const REGISTRATION_STATUSES: Record<string, string> = {
  open: "ثبت‌نام باز|Registration open",
  closed: "ثبت‌نام بسته|Registration closed",
  unknown: "ثبت‌نام نامشخص|Registration unknown",
};

export const EVENT_STATUSES: Record<string, string> = {
  upcoming: "همایش پیش‌رو|Upcoming",
  ongoing: "در حال برگزاری|Ongoing",
  finished: "برگزارشده|Finished",
  unknown: "زمان نامشخص|Dates unknown",
};

export const INDEX_NAMES: Record<string, string> = {
  scopus: "اسکوپوس (Scopus)|Scopus",
  web_of_science: "وب آو ساینس (Web of Science)|Web of Science",
  isc: "آی‌اس‌سی (ISC)|ISC",
  civilica: "سیویلیکا (Civilica)|Civilica",
  other: "سایر نمایه‌ها|Other index",
};

export const INDEX_VERIFICATION_STATUSES: Record<string, string> = {
  organizer_claim: "ادعای برگزارکننده (تأیید مستقل نشده)|Claimed by organizer (not independently verified)",
  independently_verified: "تأیید مستقل‌شده|Independently verified",
  rejected: "ادعای ردشده|Claim rejected",
  unknown: "نامشخص|Unknown",
};

export const DEADLINE_FIELDS: Record<string, string> = {
  acceptance_start: "آغاز پذیرش|Acceptance starts",
  abstract_deadline: "مهلت چکیده|Abstract deadline",
  paper_deadline: "مهلت مقاله|Paper deadline",
  result_announcement: "اعلام نتایج|Result announcement",
  final_version_deadline: "مهلت نسخه نهایی|Final version deadline",
  early_registration_deadline: "مهلت ثبت‌نام زودهنگام|Early registration deadline",
  registration_deadline: "پایان ثبت‌نام|Registration deadline",
  start_date: "آغاز همایش|Conference starts",
  end_date: "پایان همایش|Conference ends",
};

export const FEE_LABELS: Record<string, string> = {
  currency: "واحد پول|Currency",
  early_fee: "هزینه ثبت‌نام زودهنگام|Early registration fee",
  early_registration_fee: "هزینه ثبت‌نام زودهنگام|Early registration fee",
  regular_fee: "هزینه ثبت‌نام عادی|Regular registration fee",
  standard_fee: "هزینه ثبت‌نام عادی|Standard registration fee",
  late_fee: "هزینه ثبت‌نام دیرهنگام|Late registration fee",
  student_fee: "هزینه دانشجویی|Student fee",
  member_fee: "هزینه اعضا|Member fee",
  non_member_fee: "هزینه غیراعضا|Non-member fee",
  virtual_fee: "هزینه شرکت آنلاین|Virtual attendance fee",
  notes: "توضیحات|Notes",
  notes_fa: "توضیحات|Notes",
  notes_en: "توضیحات|Notes",
  payment_url: "لینک پرداخت|Payment link",
};

export const CONTACT_LABELS: Record<string, string> = {
  email: "رایانامه|Email",
  phone: "تلفن|Phone",
  telegram: "تلگرام|Telegram",
  whatsapp: "واتساپ|WhatsApp",
  address: "نشانی|Address",
  address_fa: "نشانی|Address",
  address_en: "نشانی|Address",
  secretariat: "دبیرخانه|Secretariat",
  website: "وب‌سایت|Website",
};

export const CALENDAR_KIND_LABELS: Record<string, string> = {
  acceptance_start: "آغاز پذیرش|Acceptance opens",
  abstract_deadline: "مهلت چکیده|Abstract deadline",
  paper_deadline: "مهلت مقاله|Paper deadline",
  result_announcement: "اعلام نتایج|Results",
  final_version_deadline: "نسخه نهایی|Final version",
  early_registration_deadline: "ثبت‌نام زودهنگام|Early registration",
  registration_deadline: "پایان ثبت‌نام|Registration deadline",
  start_date: "آغاز همایش|Conference start",
  end_date: "پایان همایش|Conference end",
};

export const CONFERENCE_COLLECTIONS: Array<{ value: string; label: string }> = [
  { value: "all", label: "همه همایش‌ها|All conferences" },
  { value: "national", label: "ملی|National" },
  { value: "international", label: "بین‌المللی|International" },
  { value: "open_paper", label: "پذیرش مقاله باز|Accepting papers" },
  { value: "closing_soon", label: "نزدیک به پایان|Closing soon" },
  { value: "upcoming", label: "همایش‌های آینده|Upcoming" },
  { value: "archive", label: "آرشیو|Archive" },
];

export const CONFERENCE_ORDERINGS: Array<{ value: string; label: string }> = [
  { value: "start_date", label: "نزدیک‌ترین برگزاری|Nearest start" },
  { value: "-start_date", label: "دورترین برگزاری|Farthest start" },
  { value: "paper_deadline", label: "نزدیک‌ترین مهلت مقاله|Nearest paper deadline" },
  { value: "-created_at", label: "جدیدترین انتشار|Newest published" },
  { value: "title_en", label: "عنوان (الفبا)|Title (A–Z)" },
];

export function confLabel(
  map: Record<string, string>,
  value: string | null | undefined,
  en: boolean,
): string {
  if (!value) return "—";
  return tr(en)(map[value] || value);
}

/** Localized title for a conference list/detail record. */
export function confTitle(
  item: Pick<ConferenceListItem, "title_fa" | "title_en" | "title_localized">,
  lang: string,
): string {
  if (lang === "en") return item.title_en || item.title_fa || item.title_localized?.en || "—";
  return item.title_fa || item.title_en || item.title_localized?.fa || "—";
}

export function confLocation(item: ConferenceListItem, en: boolean): string {
  const country = en ? item.country_name_en : item.country_name_fa;
  return [item.city, country].filter(Boolean).join(en ? ", " : "، ");
}

/** Render a scientific topic (string or {fa,en}) in the requested language. */
export function localizedValue(value: unknown, lang: string): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const preferred = lang === "en" ? record.en ?? record.fa : record.fa ?? record.en;
    if (typeof preferred === "string") return preferred;
    const title = record.title ?? record.name ?? record.label;
    if (typeof title === "string") return title;
    return Object.values(record)
      .filter((entry): entry is string => typeof entry === "string")
      .join(" — ");
  }
  return "";
}
