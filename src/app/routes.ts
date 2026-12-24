// Route registry: legacy demo panels + legacy path redirects (Phase 2).
// Real routes live in src/app/[lang]/…; anything that moved gets a redirect
// here so old bookmarks and demo links keep working.

/** Demo panel ids that used to render as /[lang]/<panel> routes. */
export const workspacePanels = [
  "compare",
  "watch",
  "folder",
  "searches",
  "planner",
  "calendar",
  "alerts",
  "history",
  "profile",
  "settings",
  "local",
];

/** Old /[lang]/<kind> paths → their new multi-page homes. */
export const legacyRedirects: Record<string, string> = {
  saved: "/workspace/saved",
  watch: "/workspace/watchlist",
  folder: "/workspace/folders",
  searches: "/workspace/searches",
  planner: "/workspace/planner",
  calendar: "/workspace/calendar",
  alerts: "/workspace/notifications",
  history: "/workspace",
  profile: "/workspace",
  settings: "/workspace",
  compare: "/workspace/compare",
  directory: "/atlas",
  org: "/atlas/organizations",
  country: "/atlas/countries",
  field: "/atlas/disciplines",
  program: "/atlas/programs",
  local: "/",
  guide: "/help",
};
