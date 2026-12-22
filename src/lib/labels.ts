import { tr } from "@/app/catalog";

// Bilingual label maps for backend choice values (pajouhnama-backend/common/choices.py).
// Values not present here fall back to the raw value so nothing ever renders blank.
export const OPPORTUNITY_TYPES: Record<string, string> = {
  commissioned_research: "پروژه سفارشی|Commissioned research project",
  rfp: "فراخوان|RFP",
  open_grant: "گرنت باز|Open grant",
  thematic_grant: "گرنت موضوعی|Thematic grant",
  seed_grant: "گرنت اولیه|Seed grant",
  collaborative_grant: "گرنت پژوهش مشترک|Collaborative research grant",
  data_publication: "حمایت انتشار داده|Data publication support",
  research_contract: "قرارداد پژوهشی|Research contract",
  research_tender: "مناقشه پژوهشی|Research tender",
  feasibility_study: "مطالعه امکان‌سنجی|Feasibility study",
  evaluation_project: "پروژه ارزیابی|Evaluation project",
  rnd: "تحقیق و توسعه|Research and development",
  masters_thesis: "حمایت پایان‌نامه ارشد|Master thesis support",
  phd_dissertation: "حمایت رساله دکتری|PhD dissertation support",
  funded_phd_position: "موقعیت دکتری بودجه‌دار|Funded PhD position",
  postdoc: "فرصت پسادکتری|Postdoctoral fellowship",
  visiting_fellowship: "فرصت مطالعاتی|Visiting fellowship",
  research_travel: "سفر پژوهشی|Research travel",
  innovation_challenge: "چالش نوآوری|Innovation challenge",
  research_award: "جایزه پژوهشی|Research award",
  lab_equipment: "تجهیز آزمایشگاه|Laboratory equipment",
  dataset: "مجموعه داده|Dataset",
  computing_infrastructure: "زیرساخت محاسباتی|Computing infrastructure",
  research_partner: "جست‌وجوی شریک پژوهشی|Research partner search",
  international_collaboration: "همکاری بین‌المللی|International collaboration",
  university_industry: "همکاری دانشگاه و صنعت|University-industry collaboration",
  unfunded_need: "نیاز پژوهشی بدون حمایت اعلام‌شده|Unfunded research need",
  organization_priority: "اولویت پژوهشی سازمان|Organization research priority",
  non_financial_support: "حمایت غیرمالی|Non-financial support",
  other: "سایر|Other",
};

/** Menu groupings over opportunity_type values (sent as repeated query params). */
export const TYPE_GROUPS: Record<string, string[]> = {
  grants: ["open_grant", "thematic_grant", "seed_grant", "collaborative_grant"],
  calls: ["rfp", "research_tender", "research_contract", "commissioned_research"],
  fellowships: ["postdoc", "visiting_fellowship"],
  study: ["research_travel", "feasibility_study", "evaluation_project"],
  phd_postdoc: ["masters_thesis", "phd_dissertation", "funded_phd_position", "postdoc"],
};

export const ACCEPTANCE_STATUSES: Record<string, string> = {
  upcoming: "به‌زودی|Upcoming",
  open: "باز|Open",
  rolling: "بدون مهلت ثابت|Rolling",
  closed: "بسته|Closed",
  suspended: "معلق|Suspended",
  cancelled: "لغو شده|Cancelled",
};

export const COLLECTION_TYPES: Record<string, string> = {
  open: "فرصت‌های باز|Open opportunities",
  needs: "نیازهای پژوهشی|Research needs",
  upcoming: "به‌زودی|Upcoming calls",
  rolling: "بدون مهلت ثابت|Rolling calls",
  closed: "بسته‌شده|Closed calls",
  archived: "آرشیو|Archived",
  all: "همه|All",
};

export const RECORD_TYPES: Record<string, string> = {
  opportunity: "فرصت پژوهشی|Research opportunity",
  research_need: "نیاز پژوهشی|Research need",
  research_program: "برنامه حمایتی|Research program",
  funded_project: "پروژه بودجه‌دار|Funded project",
};

export function label(
  map: Record<string, string>,
  value: string | null | undefined,
  en: boolean,
): string {
  if (!value) return "—";
  const raw = map[value] || value;
  return tr(en)(raw);
}
