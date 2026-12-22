// Single source of truth for the main navigation (Phase 2).
// hrefs are language-relative: the header prefixes them with /fa or /en.
export type NavItem = {
  id: string;
  label: string; // "فارسی|English"
  href: string;
  children?: NavItem[];
};

export const NAV: NavItem[] = [
  { id: "home", label: "خانه|Home", href: "" },
  {
    id: "opportunities",
    label: "فرصت‌های پژوهشی|Opportunities",
    href: "/opportunities",
    children: [
      { id: "results", label: "همه فرصت‌ها|All opportunities", href: "/opportunities" },
      { id: "grants", label: "گرنت‌ها|Grants", href: "/opportunities?type=grants" },
      { id: "calls", label: "فراخوان‌ها|Calls and tenders", href: "/opportunities?type=calls" },
      { id: "fellowships", label: "فلوشیپ‌ها|Fellowships", href: "/opportunities?type=fellowships" },
      { id: "study", label: "فرصت‌های مطالعاتی|Study visits", href: "/opportunities?type=study" },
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
      { id: "conferences", label: "همه همایش‌ها|All conferences", href: "/conferences" },
      { id: "conferences-national", label: "همایش‌های ملی|National conferences", href: "/conferences?scope=national" },
      { id: "conferences-international", label: "همایش‌های بین‌المللی|International conferences", href: "/conferences?scope=international" },
      { id: "conferences-papers", label: "در حال پذیرش مقاله|Accepting papers", href: "/conferences?accepting=papers" },
      { id: "conferences-calendar", label: "تقویم همایش‌ها|Conferences calendar", href: "/conferences/calendar" },
    ],
  },
  {
    id: "atlas",
    label: "کاوش علمی|Research atlas",
    href: "/atlas",
    children: [
      { id: "atlas", label: "اطلس پژوهش جهان|World research atlas", href: "/atlas" },
      { id: "country", label: "کشورها|Countries", href: "/atlas/countries" },
      { id: "org", label: "سازمان‌ها و حامیان|Organizations & sponsors", href: "/atlas/organizations" },
      { id: "field", label: "رشته‌های علمی|Disciplines", href: "/atlas/disciplines" },
      { id: "program", label: "برنامه‌های حمایتی|Support programs", href: "/atlas/programs" },
    ],
  },
  {
    id: "workspace",
    label: "میزکار من|My workspace",
    href: "/workspace",
    children: [
      { id: "workspace", label: "نمای کلی|Overview", href: "/workspace" },
      { id: "saved", label: "ذخیره‌ها|Saved", href: "/workspace/saved" },
      { id: "folder", label: "پوشه‌ها|Folders", href: "/workspace/folders" },
      { id: "compare", label: "مقایسه|Compare", href: "/workspace/compare" },
      { id: "notes", label: "یادداشت‌ها|Notes", href: "/workspace/notes" },
      { id: "planner", label: "برنامه‌ریز|Planner", href: "/workspace/planner" },
      { id: "calendar", label: "تقویم|Calendar", href: "/workspace/calendar" },
      { id: "watch", label: "دیده‌بان|Watchlist", href: "/workspace/watchlist" },
      { id: "searches", label: "جست‌وجوهای ذخیره‌شده|Saved searches", href: "/workspace/searches" },
    ],
  },
];
