"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Button } from "@/components/admin/metronic/ui/button";
import { Input } from "@/components/admin/metronic/ui/input";
import { Label } from "@/components/admin/metronic/ui/label";
import { Pagination, PaginationContent, PaginationItem } from "@/components/admin/metronic/ui/pagination";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/metronic/ui/table";
import { Textarea } from "@/components/admin/metronic/ui/textarea";
import { cn } from "@/lib/admin/utils";
import { adminNumber } from "./i18n";

/**
 * Shared building blocks for server-driven admin tables.
 *
 * Every list in the admin panel is paginated by the DRF envelope
 * (`page`, `page_size`, `count`, `next`, `previous`), not by TanStack's
 * in-memory model, so these components render the current page and call back
 * with the requested page instead of slicing rows locally.
 */

export function AdminListShell({
  title,
  description,
  toolbar,
  children,
  className,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 space-y-4", className)}>
      {(title || description || toolbar) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {title ? <h2 className="text-base font-semibold text-foreground">{title}</h2> : null}
            {description ? (
              <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {toolbar ? <div className="flex flex-wrap items-center gap-2">{toolbar}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}

export function AdminTableFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-xl border border-border bg-card", className)}>
      <Table>{children}</Table>
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <TableRow key={rowIndex}>
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <TableCell key={columnIndex}>
              <Skeleton className="h-4 w-full max-w-[9rem]" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function AdminTableEmpty({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <Table>
      <TableBody>
        <TableRow>
          <TableCell colSpan={colSpan} className="py-8 text-center text-xs text-muted-foreground">
            {children}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

/**
 * Server-side page navigation. Keyed pagination is intentionally compact:
 * previous / `page of pages` / next, which is what a DRF list actually exposes.
 */
export function AdminPagination({
  page,
  totalPages,
  count,
  en,
  onPageChange,
  disabled = false,
  className,
}: {
  page: number;
  totalPages: number;
  count?: number;
  en: boolean;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      <p className="text-xs text-muted-foreground">
        {typeof count === "number"
          ? en
            ? `${adminNumber(count, true)} records`
            : `${adminNumber(count, false)} رکورد`
          : null}
      </p>
      <Pagination className="mx-0 w-auto" aria-label={en ? "Pagination" : "صفحه‌بندی"}>
        <PaginationContent>
          <PaginationItem>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              {en ? "Previous" : "قبلی"}
            </Button>
          </PaginationItem>
          <PaginationItem>
            <span className="px-2 text-xs text-muted-foreground" dir={en ? "ltr" : "rtl"}>
              <bdi>
                {adminNumber(page, en)} / {adminNumber(totalPages, en)}
              </bdi>
            </span>
          </PaginationItem>
          <PaginationItem>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              {en ? "Next" : "بعدی"}
            </Button>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

export function AdminFilterField({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-[9rem] flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor} variant="secondary" className="text-2xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function AdminSearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  id,
  disabled,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Input
      id={id}
      type="search"
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    />
  );
}

/**
 * Disclosure row used for long JSON payloads (revision payloads, audit
 * metadata). It stays a real `<details>` so the browser handles keyboard and
 * screen-reader behaviour without custom state.
 */
export function AdminJsonDetails({
  summary,
  value,
  en,
  className,
}: {
  summary: React.ReactNode;
  value: unknown;
  en: boolean;
  className?: string;
}) {
  const text = useMemo(() => {
    try {
      return typeof value === "string" ? value : JSON.stringify(value ?? null, null, 2);
    } catch {
      return "";
    }
  }, [value]);

  return (
    <details className={cn("group rounded-md border border-border bg-muted/30", className)}>
      <summary className="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-3.5 transition-transform group-open:rotate-90" aria-hidden />
        <span>{summary}</span>
      </summary>
      <pre
        dir="ltr"
        className="max-h-72 overflow-auto border-t border-border px-3 py-2 text-2xs leading-relaxed"
      >
        {text || (en ? "No data" : "داده‌ای نیست")}
      </pre>
    </details>
  );
}

export function AdminDiffBadge({ count, en }: { count: number; en: boolean }) {
  return (
    <Badge variant="outline" appearance="light" size="sm">
      <bdi>
        {adminNumber(count, en)} {en ? (count === 1 ? "field" : "fields") : "فیلد"}
      </bdi>
    </Badge>
  );
}

export function AdminExternalLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        "inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline",
        className,
      )}
    >
      {label}
      <ExternalLink className="size-3" aria-hidden />
    </a>
  );
}

/** Reusable small hook for controlled form values in admin editors. */
export function useFormDraft<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const setValue = useCallback((name: keyof T, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
  }, []);
  const reset = useCallback((next: T) => setValues(next), []);
  return { values, setValue, reset };
}

export { Textarea };
