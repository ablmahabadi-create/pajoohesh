import { tr } from "@/app/catalog";

// Bilingual label maps for backend choice values (gitira-backend/common/choices.py).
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
  conferences: "همایش‌های علمی|Scientific conferences",
  all: "همه|All",
};

export const SUPPORT_TYPES: Record<string, string> = {
  grant: "گرنت|Grant",
  research_contract: "قرارداد پژوهشی|Research contract",
  loan: "وام|Loan",
  award: "جایزه|Award",
  fellowship: "فلوشیپ|Fellowship",
  cash_support: "پشتیبانی نقدی|Cash support",
  non_financial: "حمایت غیرمالی|Non-financial support",
  equipment: "تجهیز|Equipment",
  data: "داده|Data",
  computing_infrastructure: "زیرساخت محاسباتی|Computing infrastructure",
  travel: "سفر|Travel",
  accommodation: "اقامت|Accommodation",
  researcher_salary: "حقوق پژوهشگر|Researcher salary",
  mixed: "حمایت ترکیبی|Mixed support",
  unknown: "نامشخص|Unknown",
};

export const APPLICANT_TYPES: Record<string, string> = {
  individual: "شخص حقیقی|Individual",
  student: "دانشجو|Student",
  independent_researcher: "پژوهشگر مستقل|Independent researcher",
  faculty_member: "عضو هیئت علمی|Faculty member",
  professor: "استاد|Professor",
  postdoctoral_researcher: "پسادکتری|Postdoctoral researcher",
  university: "دانشگاه|University",
  research_institute: "پژوهشگاه|Research institute",
  company: "شرکت|Company",
  knowledge_based_company: "شرکت دانش‌بنیان|Knowledge-based company",
  startup: "استارتاپ|Startup",
  government_organization: "سازمان دولتی|Government organization",
  ngo: "سمن|NGO",
  charity: "موسسه خیریه|Charity",
  research_group: "گروه پژوهشی|Research group",
  consortium: "اتحادیه/کنسرسیوم|Consortium",
  legal_entity: "شخص حقوقی|Legal entity",
  other: "سایر|Other",
};

export const ACADEMIC_DEGREES: Record<string, string> = {
  bachelor: "کارشناسی|Bachelor",
  master: "کارشناسی ارشد|Master",
  phd: "دکتری|PhD",
  postdoc: "پسادکتری|Postdoctoral",
  no_restriction: "بدون محدودیت|No restriction",
  unknown: "نامشخص|Unknown",
};

export const CAREER_STAGES: Record<string, string> = {
  early_career: "اوایل دوره پژوهشی|Early career",
  mid_career: "میانه دوره پژوهشی|Mid-career",
  senior: "پژوهشگر ارشد|Senior",
  assistant_professor: "استادیار|Assistant professor",
  associate_professor: "دانشیار|Associate professor",
  professor: "استاد|Professor",
  no_restriction: "بدون محدودیت|No restriction",
  unknown: "نامشخص|Unknown",
};

export const VALIDITY_STATUSES: Record<string, string> = {
  verified: "تأییدشده|Verified",
  needs_review: "نیازمند بازبینی|Needs review",
  conflicting: "داده متضاد|Conflicting",
  outdated: "قدیمی|Outdated",
  unknown: "نامشخص|Unknown",
};

export const ELIGIBILITY_RESULTS: Record<string, string> = {
  compatible: "منطبق|Compatible",
  mismatch: "نامنطبق|Mismatch",
  needs_review: "نیازمند بررسی|Needs review",
};

export const OVERALL_RESULTS: Record<string, string> = {
  mismatch:
    "حداقل یک شرط الزامی ظاهراً نقض شده است؛ پیش از اقدام حتماً متن رسمی را بررسی کنید.|At least one mandatory requirement appears to be violated. Please verify the official text before applying.",
  needs_review:
    "بخشی از اطلاعات الزامی نامشخص است؛ نتیجه به‌صورت خودکار قابل تأیید نیست.|Some mandatory information is unknown; the result cannot be confirmed automatically.",
  compatible_with_checked_criteria:
    "همه شروط الزامی بررسی‌شده منطبق‌اند. این تضمین واجد شرایط بودن نیست؛ تصمیم نهایی با سازمان تأمین‌کننده است.|All checked mandatory criteria are compatible. This is not a guarantee of eligibility; the final decision rests with the funding organisation.",
};

/** Bilingual renderings of the eligibility engine's known reason strings. */
export const ELIGIBILITY_REASONS: Record<string, string> = {
  "Matches the announced requirement.": "با شرط اعلام‌شده مطابقت دارد.|Matches the announced requirement.",
  "Does not match the announced requirement.": "با شرط اعلام‌شده مطابقت ندارد.|Does not match the announced requirement.",
  "The required information was not provided.": "اطلاعات لازم ارائه نشده است.|The required information was not provided.",
  "This is not required.": "این شرط الزامی نیست.|This is not required.",
  "This is mandatory but you have not declared it.": "این شرط الزامی است اما شما اعلام نکرده‌اید.|This is mandatory but you have not declared it.",
  "Declared and required.": "اعلام شده و الزامی است.|Declared and required.",
  "This is mandatory and you do not have it.": "این شرط الزامی است و شما آن را ندارید.|This is mandatory and you do not have it.",
  "It is not announced whether this is required.": "الزامی بودن آن اعلام نشده است.|It is not announced whether this is required.",
  "The requirement is unverified or requires manual review.": "این شرط راستی‌آزمایی نشده و نیازمند بررسی دستی است.|The requirement is unverified or requires manual review.",
  "Language requirement satisfied.": "شرط زبان برآورده شده است.|Language requirement satisfied.",
  "Language requirement not met.": "شرط زبان برآورده نشده است.|Language requirement not met.",
  "Language requirements were not declared.": "شرط‌های زبان اعلام نشده‌اند.|Language requirements were not declared.",
  "Your expertise was not provided.": "تخصص شما اعلام نشده است.|Your expertise was not provided.",
  "Expertise matches.": "تخصص منطبق است.|Expertise matches.",
  "Expertise could not be matched automatically.": "تخصص به‌صورت خودکار قابل تطبیق نبود.|Expertise could not be matched automatically.",
  "Co-funding is not required.": "تأمین مالی مشترک الزامی نیست.|Co-funding is not required.",
  "Co-funding is required but your capacity was not declared.": "تأمین مالی مشترک الزامی است اما توان شما اعلام نشده است.|Co-funding is required but your capacity was not declared.",
  "Co-funding is required but unavailable.": "تأمین مالی مشترک الزامی است اما در دسترس نیست.|Co-funding is required but unavailable.",
  "Co-funding capacity declared.": "توان تأمین مالی مشترک اعلام شد.|Co-funding capacity declared.",
  "International participation status requires verification.": "وضعیت مشارکت بین‌المللی نیازمند راستی‌آزمایی است.|International participation status requires verification.",
  "Execution in Iran is not permitted for this opportunity.": "اجرای این فرصت در ایران مجاز نیست.|Execution in Iran is not permitted for this opportunity.",
  "A host is required in a specific country but the host country is unknown.": "میزبان در کشور مشخصی لازم است اما کشور میبان نامشخص است.|A host is required in a specific country but the host country is unknown.",
  "The host country does not match the requirement.": "کشور میزبان با شرط اعلام‌شده مطابقت ندارد.|The host country does not match the requirement.",
};

export const SEARCH_MODES: Record<string, string> = {
  all_words: "همه کلمات|All words",
  any_word: "هر یک از کلمات|Any word",
  exact_phrase: "عبارت دقیق|Exact phrase",
};

export const RECORD_TYPES: Record<string, string> = {
  opportunity: "فرصت پژوهشی|Research opportunity",
  research_need: "نیاز پژوهشی|Research need",
  conference: "همایش علمی|Scientific conference",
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
