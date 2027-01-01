"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/admin/metronic/ui/card";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { cn } from "@/lib/admin/utils";

/**
 * Dense KPI widget built from the Metronic Card.
 *
 * Metronic ships no KPI component; the demo pages compose Card + Progress.
 * This pattern follows the same idea and shows only real values passed by the
 * page — there is no placeholder number when the source is loading or denied.
 */
export function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  href,
  loading = false,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  icon?: LucideIcon;
  href?: string;
  loading?: boolean;
  className?: string;
}) {
  const card = (
    <Card className={cn("group h-full gap-0 transition-colors hover:border-primary/40", className)}>
      <CardHeader className="min-h-11 px-4">
        <div className="flex min-w-0 items-center gap-2">
          {Icon ? (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
              <Icon className="size-4" aria-hidden />
            </span>
          ) : null}
          <span className="truncate text-2sm font-medium text-muted-foreground">{label}</span>
        </div>
        {href ? (
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden />
        ) : null}
      </CardHeader>
      <CardContent className="px-4 py-3.5">
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <p className="text-2xl font-bold leading-none tabular-nums text-card-foreground">{value}</p>
        )}
        {detail ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{detail}</p> : null}
      </CardContent>
    </Card>
  );

  if (!href) return card;

  return (
    <Link href={href} className="block rounded-xl focus-visible:outline-none">
      {card}
    </Link>
  );
}
