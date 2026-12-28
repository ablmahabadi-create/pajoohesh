"use client";

import { ServerCrash, ShieldAlert, WifiOff } from "lucide-react";
import { adminText, type AdminLanguage, type AdminTheme } from "@/config/admin/navigation";
import { Button } from "@/components/admin/metronic/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/admin/metronic/ui/card";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";

export type AdminGateStatus = "loading" | "denied" | "network" | "server";

export function AdminStatusScreen({
  status,
  lang,
  theme,
  onRetry,
  onReturnToLogin,
}: {
  status: AdminGateStatus;
  lang: AdminLanguage;
  theme: AdminTheme;
  onRetry?: () => void;
  onReturnToLogin: () => void;
}) {
  const dir = lang === "fa" ? "rtl" : "ltr";
  const brand = adminText(lang, "گیتیرا", "Gitira");
  const subtitle = adminText(lang, "مرکز مدیریت پژوهشی", "Research Administration");

  const content =
    status === "loading" ? (
      <div role="status" aria-live="polite" className="flex w-full max-w-sm flex-col items-center gap-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-primary text-base font-extrabold text-primary-foreground">G</span>
          <span className="grid leading-tight">
            <strong className="text-base font-bold text-foreground">{brand}</strong>
            <small className="text-[11px] text-muted-foreground">{subtitle}</small>
          </span>
        </div>
        <Card className="w-full">
          <CardHeader className="flex-col items-start gap-2.5 border-0 pb-0">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-44" />
          </CardHeader>
          <CardContent className="grid gap-3 pt-4">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-5/6" />
            <Skeleton className="h-3.5 w-2/3" />
          </CardContent>
          <CardFooter className="border-0 pt-0 text-xs text-muted-foreground">
            {adminText(lang, "در حال بررسی دسترسی مدیر…", "Verifying administrator access…")}
          </CardFooter>
        </Card>
      </div>
    ) : (
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground">G</span>
          <span className="text-sm font-bold text-foreground">{brand}</span>
        </div>
        <Card className="w-full">
          <CardHeader className="justify-start gap-3 border-0 pb-0">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
              {status === "denied" ? (
                <ShieldAlert className="size-5" aria-hidden />
              ) : status === "network" ? (
                <WifiOff className="size-5" aria-hidden />
              ) : (
                <ServerCrash className="size-5" aria-hidden />
              )}
            </span>
            <h1 className="m-0 text-base font-bold leading-snug text-card-foreground">
              {status === "denied"
                ? adminText(lang, "دسترسی مجاز نیست", "Access denied")
                : adminText(lang, "بررسی دسترسی ممکن نشد", "Unable to verify access")}
            </h1>
          </CardHeader>
          <CardContent className="pt-3">
            <p className="m-0 text-sm leading-relaxed text-muted-foreground">
              {status === "network"
                ? adminText(
                    lang,
                    "ارتباط با سرور برقرار نشد. اتصال خود را بررسی و دوباره تلاش کنید.",
                    "The server could not be reached. Check your connection and try again.",
                  )
                : status === "server"
                  ? adminText(
                      lang,
                      "سرور در حال حاضر پاسخ مناسب نمی‌دهد. دوباره تلاش کنید.",
                      "The server could not complete the request. Try again.",
                    )
                  : adminText(
                      lang,
                      "این حساب اجازه ورود به پنل مدیریت را ندارد.",
                      "This account cannot access the administration panel.",
                    )}
            </p>
          </CardContent>
          <CardFooter className="flex-col-reverse justify-end gap-2 border-0 pt-0 sm:flex-row">
            {status !== "denied" && onRetry ? (
              <Button type="button" size="lg" onClick={onRetry}>
                {adminText(lang, "تلاش دوباره", "Try again")}
              </Button>
            ) : null}
            <Button type="button" size="lg" variant="outline" onClick={onReturnToLogin}>
              {adminText(lang, "بازگشت به ورود", "Return to sign in")}
            </Button>
          </CardFooter>
        </Card>
      </div>
    );

  return (
    <div data-gitira-admin="" data-admin-theme={theme} lang={lang} dir={dir}>
      <div className="flex min-h-dvh w-full items-center justify-center bg-background px-4 py-10 font-sans text-foreground">
        {content}
      </div>
    </div>
  );
}
