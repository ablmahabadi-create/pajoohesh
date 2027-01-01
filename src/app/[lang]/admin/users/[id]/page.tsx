"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ArrowRight, Copy, MailCheck, ShieldCheck, Timer } from "lucide-react";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Button } from "@/components/admin/metronic/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/admin/metronic/ui/card";
import { Separator } from "@/components/admin/metronic/ui/separator";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/admin/metronic/ui/tabs";
import { ErrorState } from "@/components/admin/patterns/error-state";
import { adminDate } from "@/components/admin/patterns/i18n";
import { adminToast } from "@/components/admin/patterns/feedback";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { UserForm } from "@/components/admin/users/user-form";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { ALLOWED_ROLES } from "@/lib/admin-session";
import { ApiError, getUser, type ManagedUser } from "@/lib/admin/admin-api";
import { setAdminPageTitle } from "@/components/admin/metronic/layout/AdminLayoutProvider";

type State = "loading" | "ready" | "forbidden" | "missing" | "error";

export default function UserDetailPage() {
  const params = useParams();
  const pathname = usePathname() || "";
  const en = pathname.startsWith("/en/");
  const lang = en ? "en" : "fa";
  const id = String(params.id);
  return <UserDetail key={id} id={id} en={en} lang={lang} />;
}

function UserDetail({ id, en, lang }: { id: string; en: boolean; lang: "fa" | "en" }) {
  const access = useAdminAccess();
  const [user, setUser] = useState<ManagedUser | null>(null);
  const [state, setState] = useState<State>("loading");
  const [identity, setIdentity] = useState<string | null | undefined>(undefined);
  const [retry, setRetry] = useState(0);

  const text = useCallback((fa: string, english: string) => (en ? english : fa), [en]);

  useEffect(() => {
    const controller = new AbortController();
    adminFetchIdentity(controller.signal).then((value) => {
      if (!controller.signal.aborted) setIdentity(value);
    });
    getUser(id, en, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        setUser(value);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = error instanceof ApiError ? error.status : 500;
        setState(status === 403 ? "forbidden" : status === 404 ? "missing" : "error");
      });
    return () => controller.abort();
  }, [id, en, retry]);

  useEffect(() => {
    if (user) setAdminPageTitle(`/${lang}/admin/users/${user.id}`, displayName(user));
  }, [user, lang]);

  const privileged = access.isSuperuser || access.roles.includes("Super Admin");
  const canEdit =
    access.caps.isAdmin &&
    typeof identity === "string" &&
    user !== null &&
    identity !== String(user.id) &&
    (privileged || (!user.is_superuser && !user.roles.some((role) => role === "Super Admin" || role === "Admin")));
  const grantable = ALLOWED_ROLES.filter((role) => privileged || (role !== "Admin" && role !== "Super Admin"));

  if (state === "loading") {
    return (
      <div className="space-y-3" role="status" aria-label={text("در حال دریافت پرونده", "Loading the profile")}>
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (state !== "ready" || !user) {
    const denied = state === "forbidden";
    return (
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${lang}/admin/users`}>
            <ArrowRight className="rtl:rotate-0 ltr:rotate-180" aria-hidden />
            {text("بازگشت به کاربران", "Back to users")}
          </Link>
        </Button>
        <ErrorState
          en={en}
          denied={denied}
          title={
            denied
              ? text("دسترسی مجاز نیست", "Access denied")
              : state === "missing"
                ? text("کاربر پیدا نشد", "User not found")
                : text("دریافت پرونده ناموفق بود", "Could not load this profile")
          }
          description={
            denied
              ? text("این پرونده برای نقش شما قابل مشاهده نیست.", "This profile is not visible to your role.")
              : state === "missing"
                ? text("این حساب حذف شده یا شناسهٔ آن معتبر نیست.", "The account was removed or the id is invalid.")
                : text("اتصال یا پاسخ سرور ناموفق بود.", "The request or the server response failed.")
          }
          onRetry={state === "error" ? () => { setState("loading"); setRetry((value) => value + 1); } : undefined}
        />
      </div>
    );
  }

  const name = displayName(user);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${lang}/admin/users`}>
            <ArrowRight className="rtl:rotate-0 ltr:rotate-180" aria-hidden />
            {text("بازگشت به کاربران", "Back to users")}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge value={user.is_active ? "active" : "inactive"} en={en} />
          {user.is_superuser ? (
            <Badge variant="primary" appearance="light" size="lg">
              {text("ابرکاربر", "Superuser")}
            </Badge>
          ) : null}
          {user.roles.map((role) => (
            <Badge key={role} variant="secondary" appearance="light" size="lg">
              <bdi dir="ltr">{role}</bdi>
            </Badge>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader className="flex-wrap">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-base font-semibold text-secondary-foreground"
              aria-hidden
            >
              {Array.from(name)[0]?.toLocaleUpperCase() ?? "?"}
            </span>
            <div className="min-w-0">
              <CardTitle className="truncate text-base">
                <bdi dir="auto">{name}</bdi>
              </CardTitle>
              <CardDescription className="mt-0.5 truncate" dir="ltr">
                {user.email || user.username}
              </CardDescription>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard
                .writeText(String(user.id))
                .then(() => adminToast.success(text("شناسه کپی شد", "ID copied"), String(user.id)))
                .catch(() => adminToast.error(text("کپی شناسه ناموفق بود", "Could not copy the ID")));
            }}
          >
            <Copy aria-hidden />
            {text("کپی شناسه", "Copy ID")}
            <bdi dir="ltr">#{user.id}</bdi>
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 border-t border-border md:grid-cols-4">
          <Fact label={text("نام کاربری", "Username")} value={<bdi dir="ltr">{user.username}</bdi>} />
          <Fact label={text("تاریخ عضویت", "Joined")} value={adminDate(user.date_joined, en)} />
          <Fact label={text("آخرین ورود", "Last sign-in")} value={adminDate(user.last_login, en)} />
          <Fact
            label={text("تأیید ایمیل", "Email verified")}
            value={
              <span className="inline-flex items-center gap-1.5 text-xs">
                <MailCheck className="size-3.5" aria-hidden />
                {user.email_verified ? text("تأییدشده", "Verified") : text("تأییدنشده", "Not verified")}
              </span>
            }
          />
        </CardContent>
      </Card>

      <Tabs defaultValue="details">
        <TabsList variant="line">
          <TabsTrigger value="details">{text("ویرایش", "Edit")}</TabsTrigger>
          <TabsTrigger value="security">{text("امنیت", "Security")}</TabsTrigger>
          <TabsTrigger value="activity">{text("فعالیت", "Activity")}</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          {canEdit ? (
            <UserForm
              mode="edit"
              en={en}
              user={user}
              grantableRoles={grantable}
              canEdit={canEdit}
              onSaved={(next) => setUser(next)}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">{text("ویرایش در دسترس نیست", "Editing is unavailable")}</CardTitle>
                <CardDescription className="mt-1 text-xs">
                  {identity === undefined
                    ? text("در حال بررسی دسترسی ویرایش…", "Verifying edit access…")
                    : identity === null
                      ? text("هویت مدیر تأیید نشد.", "Your identity could not be verified.")
                      : identity === String(user.id)
                        ? text("حساب خودتان را از این صفحه تغییر ندهید.", "Do not edit your own account from this page.")
                        : text(
                            "این حساب محافظت‌شده است یا نقش شما اجازهٔ ویرایش آن را ندارد.",
                            "This account is protected or your role cannot edit it.",
                          )}
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="security">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldCheck className="size-4" aria-hidden />
                  {text("وضعیت امنیتی", "Security state")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 border-t border-border">
                <Fact label={text("تأیید ایمیل", "Email verification")} value={user.email_verified ? text("تأییدشده", "Verified") : text("تأییدنشده", "Not verified")} />
                <Separator />
                <Fact label={text("نقش سیستمی", "Staff account")} value={user.is_staff ? text("بله", "Yes") : text("خیر", "No")} />
                <Separator />
                <Fact label={text("ابرکاربر", "Superuser")} value={user.is_superuser ? text("بله", "Yes") : text("خیر", "No")} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Timer className="size-4" aria-hidden />
                  {text("نشست‌های این حساب", "Sessions of this account")}
                </CardTitle>
              </CardHeader>
              <CardContent className="border-t border-border">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {text(
                    "نشست‌های هر حساب در این صفحه فهرست نمی‌شوند؛ مدیریت نشست‌های شما در صفحهٔ نشست‌های فعال است.",
                    "Per-account sessions are not listed here; your own sessions are managed on the active sessions page.",
                  )}
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link href={`/${lang}/admin/sessions`}>{text("نشست‌های فعال من", "My active sessions")}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{text("تاریخچهٔ فعالیت", "Activity history")}</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {text(
                  "تاریخچهٔ اختصاصی این کاربر در API فعلی فیلتر مخصوص کاربر ندارد؛ کل رویدادها در گزارش فعالیت فیلترپذیر است.",
                  "The current API has no user-scoped history filter; the full event log is filterable on the activity page.",
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="border-t border-border">
              <Button asChild variant="outline" size="sm">
                <Link href={`/${lang}/admin/audit`}>{text("گزارش فعالیت", "Activity log")}</Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-2xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-xs font-medium text-foreground">{value}</dd>
    </div>
  );
}

function displayName(user: ManagedUser) {
  return [user.first_name, user.last_name].filter((part) => part && part.trim()).join(" ") || user.username;
}

async function adminFetchIdentity(signal: AbortSignal): Promise<string | null> {
  const { adminFetch } = await import("@/lib/admin-session");
  try {
    const response = await adminFetch("/auth/me/", { signal });
    if (!response.ok) return null;
    const data = await response.json();
    return typeof data.id === "number" || (typeof data.id === "string" && data.id.length > 0) ? String(data.id) : null;
  } catch {
    return null;
  }
}
