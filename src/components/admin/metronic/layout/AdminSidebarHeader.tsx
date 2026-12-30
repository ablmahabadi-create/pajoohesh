"use client";

import Link from "next/link";
import { ChevronFirst, X } from "lucide-react";
import { adminText } from "@/config/admin/navigation";
import { cn } from "@/lib/admin/utils";
import { Button } from "@/components/admin/metronic/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/metronic/ui/tooltip";
import { useAdminLayout } from "./AdminLayoutProvider";

export function AdminSidebarHeader({ variant }: { variant: "desktop" | "mobile" }) {
  const { lang, pages, collapsed, onToggleCollapsed, onMobileOpenChange } = useAdminLayout();
  const compact = variant === "desktop" && collapsed;
  const toggledLabel = collapsed
    ? adminText(lang, "باز کردن منو", "Expand sidebar")
    : adminText(lang, "جمع کردن منو", "Collapse sidebar");
  const tooltipSide = lang === "fa" ? "left" : "right";

  return (
    <div
      className={cn(
        "admin-sidebar-header relative flex shrink-0 items-center gap-3",
        compact ? "justify-center px-0" : "px-5",
      )}
    >
      <Link
        href={`/${lang}/admin${pages[0]?.path ?? ""}`}
        onClick={() => {
          if (variant === "mobile") onMobileOpenChange(false);
        }}
        aria-label={adminText(lang, "گیتیرا — داشبورد مدیریت", "Gitira — Admin dashboard")}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#061c31]"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#5eead4] text-base font-extrabold leading-none text-[#061c31]">
          G
        </span>
        {!compact ? (
          <span className="grid min-w-0 leading-tight">
            <strong className="truncate text-[15px] font-bold text-white">
              {adminText(lang, "گیتیرا", "Gitira")}
            </strong>
            <small className="truncate text-[11px] font-normal text-white/60">
              {adminText(lang, "مرکز مدیریت پژوهشی", "Research Administration")}
            </small>
          </span>
        ) : null}
      </Link>

      {variant === "desktop" ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              mode="icon"
              size="icon"
              onClick={onToggleCollapsed}
              aria-label={toggledLabel}
              aria-expanded={!collapsed}
              className="absolute start-full top-1/2 z-20 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-border bg-card p-0 text-foreground shadow-sm hover:bg-accent hover:text-foreground rtl:translate-x-1/2"
            >
              <ChevronFirst
                className={cn("size-4", collapsed ? "ltr:rotate-180" : "rtl:rotate-180")}
                aria-hidden
              />
            </Button>
          </TooltipTrigger>
          <TooltipContent side={tooltipSide} variant="light">
            {toggledLabel}
          </TooltipContent>
        </Tooltip>
      ) : (
        <Button
          type="button"
          variant="ghost"
          mode="icon"
          size="icon"
          onClick={() => onMobileOpenChange(false)}
          aria-label={adminText(lang, "بستن منو", "Close menu")}
          className="ms-auto size-10 text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="size-5" aria-hidden />
        </Button>
      )}
    </div>
  );
}
