"use client";

import type { ReactNode } from "react";
import { CircleAlert, RotateCcw, ShieldAlert } from "lucide-react";
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from "@/components/admin/metronic/ui/alert";
import { Button } from "@/components/admin/metronic/ui/button";
import { cn } from "@/lib/admin/utils";

/**
 * Load/denied error surface for admin pages and tables.
 *
 * Metronic's DataGrid has no error state, so Gitira renders an Alert with a
 * real retry control above the grid instead of inventing a fake empty table.
 */
export function ErrorState({
  title,
  description,
  en,
  denied = false,
  onRetry,
  action,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  en: boolean;
  denied?: boolean;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}) {
  const heading = title ?? (denied ? (en ? "Access denied" : "دسترسی مجاز نیست") : en ? "Could not load this section" : "دریافت این بخش ناموفق بود");
  const detail =
    description ??
    (denied
      ? en
        ? "Your account does not have permission to view this data. The server checks access for every request."
        : "حساب شما مجوز مشاهدهٔ این داده را ندارد. مجوز هر درخواست در سرور بررسی می‌شود."
      : en
        ? "The request failed. Try again; if it keeps failing, check the connection to the server."
        : "درخواست ناموفق بود. دوباره تلاش کنید؛ اگر تکرار شد، ارتباط با سرور را بررسی کنید.");

  return (
    <Alert
      variant={denied ? "warning" : "destructive"}
      appearance="light"
      icon={denied ? "warning" : "destructive"}
      className={cn("my-3", className)}
    >
      <AlertIcon>
        {denied ? <ShieldAlert className="size-5" aria-hidden /> : <CircleAlert className="size-5" aria-hidden />}
      </AlertIcon>
      <AlertContent>
        <AlertTitle>{heading}</AlertTitle>
        <AlertDescription>{detail}</AlertDescription>
        {onRetry || action ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RotateCcw aria-hidden />
                {en ? "Try again" : "تلاش دوباره"}
              </Button>
            ) : null}
            {action}
          </div>
        ) : null}
      </AlertContent>
    </Alert>
  );
}
