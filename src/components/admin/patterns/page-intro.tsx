"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/admin/utils";

/**
 * Page introduction row.
 *
 * The AdminShell toolbar already renders the page `<h1>` (and the shell CSS
 * hides duplicate page headings), so this component intentionally renders no
 * heading — only the optional eyebrow, description and page-level actions.
 */
export function PageIntro({
  eyebrow,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  if (!eyebrow && !description && !actions) return null;

  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 pb-5", className)}>
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <span className="block text-2xs font-bold uppercase tracking-wider text-primary">{eyebrow}</span>
        ) : null}
        {description ? <p className="text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}
