// Single source of truth for the main navigation (R03).
// hrefs are language-relative: the header and footer prefix them with /fa or /en.
// Every href must point to an existing route; do not add dead links here.
export type NavItem = {
  id: string;
  label: string; // "فارسی|English"
  href: string;
  /** Icon key rendered by the header (only used for the workspace item). */
  icon?: "workspace";
  children?: NavItem[];
};

export const NAV: NavItem[] = [
  {
    id: "opportunities",
    label: "فرصت‌های پژوهشی|Opportunities",
    href: "/opportunities",
    children: [
      { id: "all-opportunities", label: "همه فرصت‌ها|All opportunities", href: "/opportunities" },
      { id: "grants", label: "گرنت‌ها|Grants", href: "/opportunities?type=grants" },
      { id: "study", label: "فرصت مطالعاتی|Study visits", href: "/opportunities?type=study" },
      { id: "fellowships", label: "فلوشیپ|Fellowships", href: "/opportunities?type=fellowships" },
      { id: "phd-postdoc", label: "دکتری و پسادکتری|PhD & postdoc", href: "/opportunities?type=phd_postdoc" },
      { id: "closing", label: "نزدیک به پایان|Closing soon", href: "/opportunities?closing=30" },
      { id: "advanced", label: "جست‌وجوی پیشرفته|Advanced search", href: "/opportunities/advanced" },
    ],
  },
  { id: "needs", label: "نیازهای پژوهشی|Research needs", href: "/needs" },
  {
    id: "conferences",
    label: "همایش‌ها|Conferences",
    href: "/conferences",
    children: [
      { id: "all-conferences", label: "همه|All conferences", href: "/conferences" },
      { id: "conferences-national", label: "ملی|National", href: "/conferences?scope=national" },
      { id: "conferences-international", label: "بین‌المللی|International", href: "/conferences?scope=international" },
      { id: "conferences-papers", label: "پذیرش مقاله|Accepting papers", href: "/conferences?accepting=papers" },
      { id: "conferences-calendar", label: "تقویم|Calendar", href: "/conferences/calendar" },
    ],
  },
  {
    id: "atlas",
    label: "کاوش علمی|Research atlas",
    href: "/atlas",
    children: [
      { id: "country", label: "کشورها|Countries", href: "/atlas/countries" },
      { id: "org", label: "سازمان‌ها|Organizations", href: "/atlas/organizations" },
      { id: "field", label: "رشته‌ها|Disciplines", href: "/atlas/disciplines" },
      { id: "program", label: "برنامه‌های حمایتی|Support programs", href: "/atlas/programs" },
    ],
  },
  {
    id: "workspace",
    label: "میزکار من|My workspace",
    href: "/workspace",
    icon: "workspace",
    children: [
      { id: "workspace-home", label: "نمای کلی|Overview", href: "/workspace" },
      { id: "saved", label: "ذخیره‌ها|Saved", href: "/workspace/saved" },
      { id: "calendar", label: "تقویم|Calendar", href: "/workspace/calendar" },
      { id: "planner", label: "برنامه‌ریز|Planner", href: "/workspace/planner" },
      { id: "compare", label: "مقایسه|Compare", href: "/workspace/compare" },
      { id: "notes", label: "یادداشت‌ها|Notes", href: "/workspace/notes" },
      { id: "alerts", label: "اعلان‌ها|Notifications", href: "/workspace/notifications" },
    ],
  },
];

export type FooterGroup = {
  title: string; // "فارسی|English"
  links: NavItem[];
};

export const FOOTER_GROUPS: FooterGroup[] = [
  {
    title: "کاوش|Explore",
    links: [
      { id: "f-opportunities", label: "فرصت‌های پژوهشی|Research opportunities", href: "/opportunities" },
      { id: "f-needs", label: "نیازهای پژوهشی|Research needs", href: "/needs" },
      { id: "f-conferences", label: "همایش‌ها|Conferences", href: "/conferences" },
      { id: "f-atlas", label: "کاوش علمی|Research atlas", href: "/atlas" },
    ],
  },
  {
    title: "اطلس|Atlas",
    links: [
      { id: "f-countries", label: "کشورها|Countries", href: "/atlas/countries" },
      { id: "f-organizations", label: "سازمان‌ها|Organizations", href: "/atlas/organizations" },
      { id: "f-disciplines", label: "رشته‌ها|Disciplines", href: "/atlas/disciplines" },
      { id: "f-programs", label: "برنامه‌های حمایتی|Support programs", href: "/atlas/programs" },
    ],
  },
  {
    title: "میزکار|Workspace",
    links: [
      { id: "f-workspace", label: "نمای کلی|Overview", href: "/workspace" },
      { id: "f-saved", label: "ذخیره‌ها|Saved", href: "/workspace/saved" },
      { id: "f-calendar", label: "تقویم|Calendar", href: "/workspace/calendar" },
      { id: "f-planner", label: "برنامه‌ریز|Planner", href: "/workspace/planner" },
      { id: "f-notifications", label: "اعلان‌ها|Notifications", href: "/workspace/notifications" },
    ],
  },
  {
    title: "حساب و جست‌وجو|Account & search",
    links: [
      { id: "f-login", label: "ورود|Sign in", href: "/login" },
      { id: "f-register", label: "ثبت‌نام|Create account", href: "/login?mode=register" },
      { id: "f-reset", label: "بازیابی رمز عبور|Reset password", href: "/login?mode=reset" },
      { id: "f-advanced", label: "جست‌وجوی پیشرفته|Advanced search", href: "/opportunities/advanced" },
    ],
  },
];

/** Bottom mobile bar: icon order matches the original bar (Home, Search, Saved, Planner, Account). */
export const BOTTOM_LINKS: NavItem[] = [
  { id: "bottom-home", label: "خانه|Home", href: "" },
  { id: "bottom-search", label: "جست‌وجو|Search", href: "/opportunities" },
  { id: "bottom-saved", label: "ذخیره‌ها|Saved", href: "/workspace/saved" },
  { id: "bottom-planner", label: "برنامه‌ریز|Planner", href: "/workspace/planner" },
  { id: "bottom-account", label: "حساب من|Account", href: "/workspace" },
];
