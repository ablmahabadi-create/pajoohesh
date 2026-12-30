"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, Pin, Search } from "lucide-react";
import {
  adminHref,
  adminText,
  isAdminHrefActive,
  type AdminLanguage,
  type AdminNavPage,
} from "@/config/admin/navigation";
import { cn } from "@/lib/admin/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/metronic/ui/tooltip";
import { useAdminLayout } from "./AdminLayoutProvider";

function pinLabel(lang: AdminLanguage, pinned: boolean, title: string): string {
  return pinned
    ? `${adminText(lang, "حذف از علاقه‌مندی‌ها", "Unpin")} ${title}`
    : `${adminText(lang, "افزودن به علاقه‌مندی‌ها", "Pin")} ${title}`;
}

function SidebarPinButton({
  page,
  pinned,
  onToggle,
  lang,
}: {
  page: AdminNavPage;
  pinned: boolean;
  onToggle: (path: string) => void;
  lang: AdminLanguage;
}) {
  return (
    <button
      type="button"
      onClick={() => onToggle(page.path)}
      aria-label={pinLabel(lang, pinned, page[lang])}
      aria-pressed={pinned}
      className={cn(
        "absolute end-1.5 top-1/2 z-10 grid size-7 -translate-y-1/2 place-items-center rounded-md text-white/60 transition-opacity hover:bg-white/10 hover:text-white focus-visible:opacity-100",
        pinned ? "text-[#5eead4] opacity-100" : "opacity-0 group-hover:opacity-100",
      )}
    >
      <Pin className="size-3.5" aria-hidden />
    </button>
  );
}

function SidebarPageRow({
  page,
  lang,
  pathname,
  pinned,
  onTogglePinned,
  onNavigate,
}: {
  page: AdminNavPage;
  lang: AdminLanguage;
  pathname: string;
  pinned: boolean;
  onTogglePinned: (path: string) => void;
  onNavigate: () => void;
}) {
  const href = adminHref(lang, page.path);
  const active = isAdminHrefActive(pathname, href, page.path);

  return (
    <div className="group relative">
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-9 w-full items-center gap-2.5 rounded-lg px-3 pe-9 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white",
          active && "bg-sidebar-active text-white hover:bg-sidebar-active hover:text-white",
        )}
      >
        <page.icon className="size-4 shrink-0 opacity-85" aria-hidden />
        <span className="truncate">{page[lang]}</span>
      </Link>
      <SidebarPinButton page={page} pinned={pinned} onToggle={onTogglePinned} lang={lang} />
    </div>
  );
}

function SidebarGroup({ group, pathname, lang, children }: { group: { id: string; fa: string; en: string; icon: React.ElementType; pages: AdminNavPage[] }; pathname: string; lang: AdminLanguage; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(() => group.id === "access" || group.pages.some((page) => isAdminHrefActive(pathname, adminHref(lang, page.path), page.path)));
  return <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="group/nav mb-1">
    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-lg px-3 text-[13px] font-semibold text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white [&::-webkit-details-marker]:hidden">
      <group.icon className="size-4 shrink-0" aria-hidden /><span className="flex-1">{group[lang]}</span><ChevronDown className="size-4 transition-transform group-open/nav:rotate-180" aria-hidden />
    </summary>
    <div className="ps-2">{children}</div>
  </details>;
}

export function AdminSidebarMenu({ variant }: { variant: "desktop" | "mobile" }) {
  const {
    lang,
    collapsed,
    groups,
    pages,
    pinned,
    recent,
    pathname,
    onTogglePinned,
    onMobileOpenChange,
  } = useAdminLayout();
  const [query, setQuery] = React.useState("");
  const isCollapsed = variant === "desktop" && collapsed;

  const closeMobile = () => {
    if (variant === "mobile") onMobileOpenChange(false);
  };

  if (isCollapsed) {
    const tooltipSide = lang === "fa" ? "left" : "right";
    return (
      <nav
        aria-label={adminText(lang, "ناوبری مدیریت", "Admin navigation")}
        className="flex h-auto flex-col items-center gap-1 px-3 py-4"
      >
        {pages.map((page) => {
          const href = adminHref(lang, page.path);
          const active = isAdminHrefActive(pathname, href, page.path);
          return (
            <Tooltip key={page.path || "dashboard"}>
              <TooltipTrigger asChild>
                <Link
                  href={href}
                  aria-label={page[lang]}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative grid size-10 place-items-center rounded-lg text-white/75 transition-colors after:hidden hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white",
                    active && "bg-sidebar-active text-white hover:bg-sidebar-active hover:text-white",
                  )}
                >
                  <page.icon className="size-[18px]" aria-hidden />
                </Link>
              </TooltipTrigger>
              <TooltipContent side={tooltipSide} variant="light">
                {page[lang]}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    );
  }

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const searchResults = normalizedQuery
    ? pages.filter((page) =>
        `${page.fa} ${page.en} ${page.keywords} ${adminHref(lang, page.path)}`
          .toLocaleLowerCase()
          .includes(normalizedQuery),
      )
    : [];
  const pinnedPages = pinned
    .map((path) => pages.find((page) => page.path === path))
    .filter((page): page is AdminNavPage => Boolean(page));
  const recentPages = recent
    .map((path) => pages.find((page) => page.path === path))
    .filter((page): page is AdminNavPage => page !== undefined && !pinned.includes(page.path));

  return (
    <nav aria-label={adminText(lang, "ناوبری مدیریت", "Admin navigation")} className="block h-auto w-full min-w-0">
      <div className="px-4 pb-2 pt-4">
        <label className="relative block">
          <span className="sr-only">{adminText(lang, "جست‌وجو در منو", "Search menu")}</span>
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-white/55"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={adminText(lang, "جست‌وجو در منو", "Search menu")}
            className="h-9 w-full rounded-lg border border-white/10 bg-white/5 pe-3 ps-9 text-xs text-white outline-none transition-colors placeholder:text-white/55 focus:border-[#5eead4]/70 focus:ring-2 focus:ring-[#5eead4]/25"
          />
        </label>
      </div>

      {normalizedQuery ? (
        <div className="px-3 pb-4">
          {searchResults.length > 0 ? (
            <>
              <p className="m-0 px-2 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-white/60">
                {adminText(lang, "نتیجه‌ها", "Results")}
              </p>
              <div className="grid grid-cols-1 gap-0.5">
                {searchResults.map((page) => (
                  <SidebarPageRow
                    key={page.path || "dashboard"}
                    page={page}
                    lang={lang}
                    pathname={pathname}
                    pinned={pinned.includes(page.path)}
                    onTogglePinned={onTogglePinned}
                    onNavigate={closeMobile}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="m-0 px-2 py-3 text-xs text-white/60">
              {adminText(lang, "صفحه‌ای پیدا نشد.", "No pages found.")}
            </p>
          )}
        </div>
      ) : (
        <div className="px-3 pb-4">
          {groups.map((group) => group.id === "overview" ? (
            <section key={group.id} aria-label={group[lang]} className="mb-2">
              {group.pages.map((page) => <SidebarPageRow key={page.path || "dashboard"} page={page} lang={lang} pathname={pathname} pinned={pinned.includes(page.path)} onTogglePinned={onTogglePinned} onNavigate={closeMobile} />)}
            </section>
          ) : (
            <SidebarGroup key={`${group.id}:${pathname}`} group={group} pathname={pathname} lang={lang}>
              {group.pages.map((page) => <SidebarPageRow key={page.path || "dashboard"} page={page} lang={lang} pathname={pathname} pinned={pinned.includes(page.path)} onTogglePinned={onTogglePinned} onNavigate={closeMobile} />)}
            </SidebarGroup>
          ))}

          {pinnedPages.length > 0 ? (
            <section aria-label={adminText(lang, "علاقه‌مندی‌ها", "Pinned")} className="mb-1">
              <p className="m-0 px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-white/60">
                {adminText(lang, "علاقه‌مندی‌ها", "Pinned")}
              </p>
              <div className="grid grid-cols-1 gap-0.5">
                {pinnedPages.map((page) => (
                  <SidebarPageRow
                    key={page.path || "dashboard"}
                    page={page}
                    lang={lang}
                    pathname={pathname}
                    pinned
                    onTogglePinned={onTogglePinned}
                    onNavigate={closeMobile}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {recentPages.length > 0 ? (
            <section aria-label={adminText(lang, "صفحات اخیر", "Recent")} className="mt-2">
              <p className="m-0 px-3 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-wider text-white/60">
                {adminText(lang, "صفحات اخیر", "Recent")}
              </p>
              <div className="grid grid-cols-1 gap-0.5">
                {recentPages.map((page) => (
                  <SidebarPageRow
                    key={page.path || "dashboard"}
                    page={page}
                    lang={lang}
                    pathname={pathname}
                    pinned={false}
                    onTogglePinned={onTogglePinned}
                    onNavigate={closeMobile}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </nav>
  );
}
