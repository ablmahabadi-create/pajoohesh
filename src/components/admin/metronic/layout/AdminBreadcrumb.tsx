"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { adminText } from "@/config/admin/navigation";
import { cn } from "@/lib/admin/utils";
import { useAdminLayout } from "./AdminLayoutProvider";

export function AdminBreadcrumb({ className }: { className?: string }) {
  const { breadcrumb, lang } = useAdminLayout();
  if (breadcrumb.length === 0) return null;

  return (
    <nav aria-label={adminText(lang, "مسیر صفحه", "Breadcrumb")} className={cn("block w-full min-w-0", className)}>
      <ol className="m-0 flex min-w-0 list-none flex-wrap items-center gap-1.5 p-0 text-xs font-medium">
        {breadcrumb.map((item, index) => {
          const isLast = index === breadcrumb.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
              {isLast ? (
                <span aria-current="page" className="max-w-[16rem] truncate font-semibold text-foreground">
                  {item.label}
                </span>
              ) : item.href ? (
                <Link
                  href={item.href}
                  className="truncate text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="truncate text-muted-foreground">{item.label}</span>
              )}
              {!isLast ? (
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
