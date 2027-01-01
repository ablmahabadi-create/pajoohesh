"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/admin/metronic/ui/button";
import { adminNumber } from "./i18n";
import { cn } from "@/lib/admin/utils";

/**
 * Bulk action bar for selected table rows.
 *
 * Metronic has no standalone bulk-actions component (the demos compose it
 * inline); this is the reusable Gitira pattern — a checkbox column in the
 * DataGrid plus this bar, as recommended by the interaction guidelines.
 */
export function BulkActionBar({
  count,
  en,
  onClear,
  children,
  className,
}: {
  count: number;
  en: boolean;
  onClear: () => void;
  children?: ReactNode;
  className?: string;
}) {
  if (count <= 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "sticky bottom-4 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="text-sm font-semibold tabular-nums text-card-foreground">
          {adminNumber(count, en)}{" "}
          {en ? (count === 1 ? "row selected" : "rows selected") : "ردیف انتخاب‌شده"}
        </span>
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X aria-hidden />
          {en ? "Clear selection" : "لغو انتخاب"}
        </Button>
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2.5">{children}</div> : null}
    </div>
  );
}
