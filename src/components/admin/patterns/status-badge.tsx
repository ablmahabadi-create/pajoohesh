"use client";

import { Badge } from "@/components/admin/metronic/ui/badge";
import { statusLabel, statusTone } from "./status-dictionary";

export { statusLabel, statusTone } from "./status-dictionary";

/**
 * Domain status badge built on the Metronic Badge.
 *
 * Colour is never the only signal: the badge always carries the translated
 * status text, so the meaning survives grayscale and low-contrast displays.
 */
export function StatusBadge({
  value,
  en,
  className,
}: {
  value: string | null | undefined;
  en: boolean;
  className?: string;
}) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant={statusTone(value)} appearance="light" size="lg" className={className}>
      <bdi dir="auto">{statusLabel(value, en)}</bdi>
    </Badge>
  );
}
