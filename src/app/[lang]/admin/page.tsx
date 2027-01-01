"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Activity, ArrowUpRight, Building2, ClipboardList, Inbox, UploadCloud, Users, type LucideIcon } from "lucide-react";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { Button } from "@/components/admin/metronic/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/admin/metronic/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/admin/metronic/ui/tabs";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/admin/metronic/charts/chart";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/metronic/ui/table";
import { ErrorState } from "@/components/admin/patterns/error-state";
import { adminDate, adminNumber } from "@/components/admin/patterns/i18n";
import { KpiCard } from "@/components/admin/patterns/kpi-card";
import { PageIntro } from "@/components/admin/patterns/page-intro";
import { useServerList, type ServerListResult } from "@/components/admin/patterns/server-list";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { ApiError, getAnalytics, type Analytics } from "@/lib/admin/admin-api";

type Row = {
  id: string | number;
  original_title?: string;
  title?: string;
  title_fa?: string;
  title_en?: string;
  status?: string;
  publication_status?: string;
  review_status?: string;
  created_at?: string;
  action?: string;
  actor_username?: string;
  error_rows?: number;
};

/** Shared Metronic card frame used by every dashboard section. */
function Panel({
  title,
  description,
  href,
  linkLabel,
  children,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="h-full gap-0">
      <CardHeader className="min-h-14 items-start gap-2 px-4 py-3">
        <div className="min-w-0 space-y-0.5">
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          <CardDescription className="text-xs leading-relaxed">{description}</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0">
          <Link href={href}>
            {linkLabel}
            <ArrowUpRight aria-hidden />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="min-w-0 px-4 py-3">{children}</CardContent>
    </Card>
  );
}

/** Loading skeleton, denied and retry states for one dashboard source. */
function PanelState({
  source,
  en,
  loadingRows = 3,
}: {
  source: ServerListResult<Row>;
  en: boolean;
  loadingRows?: number;
}) {
  if (source.state === "loading" || source.state === "idle") {
    return (
      <div className="space-y-2.5" role="status" aria-label={en ? "Loading" : "در حال بارگذاری"}>
        {Array.from({ length: loadingRows }).map((_, index) => (
          <Skeleton key={index} className="h-5 w-full" />
        ))}
      </div>
    );
  }
  if (source.state === "denied") return <ErrorState en={en} denied />;
  if (source.state === "error" || source.state === "expired") return <ErrorState en={en} onRetry={source.retry} />;
  return null;
}

export default function Dashboard() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const lang = en ? "en" : "fa";
  const { caps } = useAdminAccess();
  const adminHref = (path: string) => `/${lang}/admin${path}`;
  const text = (fa: string, english: string) => (en ? english : fa);

  // Every widget reads a real DRF endpoint and is gated by the same capability
  // that guards the corresponding page. No placeholder numbers are rendered.
  const queue = useServerList<Row>({
    endpoint: "/editorial/opportunities/",
    params: { queue: "all" },
    page: 1,
    pageSize: 5,
    enabled: caps.canReview,
  });
  const inbox = useServerList<Row>({
    endpoint: "/editorial/submissions/",
    params: {},
    page: 1,
    pageSize: 5,
    enabled: caps.canAccessInbox,
  });
  const imports = useServerList<Row>({
    endpoint: "/editorial/import/batches/",
    params: {},
    page: 1,
    pageSize: 100,
    enabled: caps.canUseImports,
  });
  const audit = useServerList<Row>({
    endpoint: "/editorial/audit-logs/",
    params: {},
    page: 1,
    pageSize: 5,
    enabled: caps.isAdmin,
  });
  const users = useServerList<Row>({
    endpoint: "/admin/users/",
    params: {},
    page: 1,
    pageSize: 1,
    enabled: caps.isAdmin,
  });
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [dashboardTab, setDashboardTab] = useState("overview");
  const [analyticsState, setAnalyticsState] = useState<"loading" | "ready" | "denied" | "error">("loading");
  const [analyticsRefresh, setAnalyticsRefresh] = useState(0);

  useEffect(() => {
    if (!caps.isAdmin) return;
    const controller = new AbortController();
    getAnalytics(en, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setAnalytics(data);
        setAnalyticsState("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setAnalyticsState(error instanceof ApiError && error.status === 403 ? "denied" : "error");
      });
    return () => controller.abort();
  }, [caps.isAdmin, en, analyticsRefresh]);

  const retryAnalytics = () => setAnalyticsRefresh((value) => value + 1);

  const metrics: { label: string; detail: string; source: ServerListResult<Row>; path: string; icon: LucideIcon }[] = [
    ...(caps.canReview
      ? [
          {
            label: text("صف فرصت‌ها", "Opportunity queue"),
            detail: text("پیش‌نویس‌ها و نسخه‌ها", "Drafts and revisions"),
            source: queue,
            path: "/queue",
            icon: ClipboardList,
          },
        ]
      : []),
    ...(caps.canAccessInbox
      ? [
          {
            label: text("پیشنهادهای فرصت", "Opportunity suggestions"),
            detail: text("همه وضعیت‌ها", "All statuses"),
            source: inbox,
            path: "/inbox",
            icon: Inbox,
          },
        ]
      : []),
    ...(caps.isAdmin
      ? [
          {
            label: text("کاربران", "Users"),
            detail: text("همه حساب‌ها", "All accounts"),
            source: users,
            path: "/users",
            icon: Users,
          },
          {
            label: text("رویدادهای ثبت‌شده", "Recorded events"),
            detail: text("همه فعالیت‌ها", "All activity"),
            source: audit,
            path: "/audit",
            icon: Activity,
          },
        ]
      : []),
  ];

  const errorBatches = (imports.data?.results ?? []).filter(
    (item) => typeof item.error_rows === "number" && item.error_rows > 0,
  );

  const contentChartData = analytics
    ? [
        { key: "opportunities", label: text("فرصت‌ها", "Opportunities"), value: analytics.content.opportunities },
        { key: "conferences", label: text("همایش‌ها", "Conferences"), value: analytics.content.conferences },
        { key: "research_needs", label: text("نیازهای پژوهشی", "Research needs"), value: analytics.content.research_needs },
        { key: "organizations", label: text("سازمان‌ها", "Organizations"), value: analytics.content.organizations },
      ]
    : [];
  const userChartData = analytics
    ? [
        { name: text("فعال", "Active"), value: analytics.users.active, fill: "var(--primary)" },
        {
          name: text("غیرفعال", "Inactive"),
          value: Math.max(0, analytics.users.total - analytics.users.active),
          fill: "var(--muted-foreground)",
        },
      ]
    : [];
  const dashboardTabs = [
    { id: "overview", label: text("نمای کلی", "Overview") },
    ...(caps.canAccessContent ? [{ id: "content", label: text("محتوا", "Content") }] : []),
    ...(caps.isAdmin ? [{ id: "users", label: text("کاربران", "Users") }] : []),
    ...(caps.isAdmin ? [{ id: "فعالیت", label: text("فعالیت", "Activity") }] : []),
  ];

  const contentChartData = analytics
    ? [
        { key: "opportunities", label: text("فرصت‌ها", "Opportunities"), value: analytics.content.opportunities },
        { key: "conferences", label: text("همایش‌ها", "Conferences"), value: analytics.content.conferences },
        { key: "research_needs", label: text("نیازهای پژوهشی", "Research needs"), value: analytics.content.research_needs },
        { key: "organizations", label: text("سازمان‌ها", "Organizations"), value: analytics.content.organizations },
      ]
    : [];
  const userChartData = analytics
    ? [
        { name: text("فعال", "Active"), value: analytics.users.active, fill: "var(--primary)" },
        {
          name: text("غیرفعال", "Inactive"),
          value: Math.max(0, analytics.users.total - analytics.users.active),
          fill: "var(--muted-foreground)",
        },
      ]
    : [];
  const dashboardTabs = [
    { id: "overview", label: text("نمای کلی", "Overview") },
    ...(caps.canAccessContent ? [{ id: "content", label: text("محتوا", "Content") }] : []),
    ...(caps.isAdmin ? [{ id: "users", label: text("کاربران", "Users") }] : []),
    ...(caps.isAdmin ? [{ id: "فعالیت", label: text("فعالیت", "Activity") }] : []),
  ];

  const contentChartData = analytics
    ? [
        { key: "opportunities", label: text("فرصت‌ها", "Opportunities"), value: analytics.content.opportunities },
        { key: "conferences", label: text("همایش‌ها", "Conferences"), value: analytics.content.conferences },
        { key: "research_needs", label: text("نیازهای پژوهشی", "Research needs"), value: analytics.content.research_needs },
        { key: "organizations", label: text("سازمان‌ها", "Organizations"), value: analytics.content.organizations },
      ]
    : [];
  const userChartData = analytics
    ? [
        { name: text("فعال", "Active"), value: analytics.users.active, fill: "var(--primary)" },
        {
          name: text("غیرفعال", "Inactive"),
          value: Math.max(0, analytics.users.total - analytics.users.active),
          fill: "var(--muted-foreground)",
        },
      ]
    : [];
  const dashboardTabs = [
    { id: "overview", label: text("نمای کلی", "Overview") },
    ...(caps.canAccessContent ? [{ id: "content", label: text("محتوا", "Content") }] : []),
    ...(caps.isAdmin ? [{ id: "users", label: text("کاربران", "Users") }] : []),
    ...(caps.isAdmin ? [{ id: "فعالیت", label: text("فعالیت", "Activity") }] : []),
  ];

  const contentChartData = analytics
    ? [
        { key: "opportunities", label: text("فرصت‌ها", "Opportunities"), value: analytics.content.opportunities },
        { key: "conferences", label: text("همایش‌ها", "Conferences"), value: analytics.content.conferences },
        { key: "research_needs", label: text("نیازهای پژوهشی", "Research needs"), value: analytics.content.research_needs },
        { key: "organizations", label: text("سازمان‌ها", "Organizations"), value: analytics.content.organizations },
      ]
    : [];
  const userChartData = analytics
    ? [
        { name: text("فعال", "Active"), value: analytics.users.active, fill: "var(--primary)" },
        {
          name: text("غیرفعال", "Inactive"),
          value: Math.max(0, analytics.users.total - analytics.users.active),
          fill: "var(--muted-foreground)",
        },
      ]
    : [];
  const dashboardTabs = [
    { id: "overview", label: text("نمای کلی", "Overview") },
    ...(caps.canAccessContent ? [{ id: "content", label: text("محتوا", "Content") }] : []),
    ...(caps.isAdmin ? [{ id: "users", label: text("کاربران", "Users") }] : []),
    ...(caps.isAdmin ? [{ id: "فعالیت", label: text("فعالیت", "Activity") }] : []),
  ];

  const contentChartData = analytics
    ? [
        { key: "opportunities", label: text("فرصت‌ها", "Opportunities"), value: analytics.content.opportunities },
        { key: "conferences", label: text("همایش‌ها", "Conferences"), value: analytics.content.conferences },
        { key: "research_needs", label: text("نیازهای پژوهشی", "Research needs"), value: analytics.content.research_needs },
        { key: "organizations", label: text("سازمان‌ها", "Organizations"), value: analytics.content.organizations },
      ]
    : [];
  const userChartData = analytics
    ? [
        { name: text("فعال", "Active"), value: analytics.users.active, fill: "var(--primary)" },
        {
          name: text("غیرفعال", "Inactive"),
          value: Math.max(0, analytics.users.total - analytics.users.active),
          fill: "var(--muted-foreground)",
        },
      ]
    : [];
  const dashboardTabs = [
    { id: "overview", label: text("نمای کلی", "Overview") },
    ...(caps.canAccessContent ? [{ id: "content", label: text("محتوا", "Content") }] : []),
    ...(caps.isAdmin ? [{ id: "users", label: text("کاربران", "Users") }] : []),
    ...(caps.isAdmin ? [{ id: "فعالیت", label: text("فعالیت", "Activity") }] : []),
  ];

  const contentChartData = analytics
    ? [
        { key: "opportunities", label: text("ÙØ±ØµØªâ€ŒÙ‡Ø§", "Opportunities"), value: analytics.content.opportunities },
        { key: "conferences", label: text("Ù‡Ù…Ø§ÛŒØ´â€ŒÙ‡Ø§", "Conferences"), value: analytics.content.conferences },
        { key: "research_needs", label: text("Ù†ÛŒØ§Ø²Ù‡Ø§ÛŒ Ù¾Ú˜ÙˆÙ‡Ø´ÛŒ", "Research needs"), value: analytics.content.research_needs },
        { key: "organizations", label: text("Ø³Ø§Ø²Ù…Ø§Ù†â€ŒÙ‡Ø§", "Organizations"), value: analytics.content.organizations },
      ]
    : [];
  const userChartData = analytics
    ? [
        { name: text("ÙØ¹Ø§Ù„", "Active"), value: analytics.users.active, fill: "var(--primary)" },
        {
          name: text("ØºÛŒØ±ÙØ¹Ø§Ù„", "Inactive"),
          value: Math.max(0, analytics.users.total - analytics.users.active),
          fill: "var(--muted-foreground)",
        },
      ]
    : [];
  const dashboardTabs = [
    { id: "overview", label: text("Ù†Ù…Ø§ÛŒ Ú©Ù„ÛŒ", "Overview") },
    ...(caps.canAccessContent ? [{ id: "content", label: text("Ù…Ø­ØªÙˆØ§", "Content") }] : []),
    ...(caps.isAdmin ? [{ id: "users", label: text("Ú©Ø§Ø±Ø¨Ø±Ø§Ù†", "Users") }] : []),
    ...(caps.isAdmin ? [{ id: "ÙØ¹Ø§Ù„ÛŒØª", label: text("ÙØ¹Ø§Ù„ÛŒØª", "Activity") }] : []),
  ];

  const quickLinks: { href: string; label: string; icon: LucideIcon }[] = [
    ...(caps.canAccessContent
      ? [{ href: adminHref("/content"), label: text("مدیریت محتوا", "Manage content"), icon: ArrowUpRight }]
      : []),
    ...(caps.canUseImports
      ? [{ href: adminHref("/imports"), label: text("ورود گروهی", "Bulk import"), icon: UploadCloud }]
      : []),
    ...(caps.canReview
      ? [{ href: adminHref("/queue"), label: text("صف تحریریه", "Editorial queue"), icon: ArrowUpRight }]
      : []),
  ];


  return (
    <section className="min-w-0 space-y-5">
      <PageIntro
        description={text(
          "صف‌های جاری و ورودی‌های تازه را بررسی کنید و به کارهای مدیریت برسید.",
          "Review current queues and new submissions, then continue with administrative work.",
        )}
        actions={
          quickLinks.length ? (
            <>
              {quickLinks.map(({ href, label, icon: Icon }) => (
                <Button asChild key={href} variant="outline" size="sm">
                  <Link href={href}>
                    <Icon aria-hidden />
                    {label}
                  </Link>
                </Button>
              ))}
            </>
          ) : undefined
        }
      />

      {metrics.length ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(({ label, detail, source, path, icon }) => (
            <KpiCard
              key={path}
              label={label}
              detail={detail}
              icon={icon}
              href={adminHref(path)}
              loading={source.state === "loading" || source.state === "idle"}
              value={typeof source.data?.count === "number" ? adminNumber(source.data.count, en) : "—"}
            />
          ))}
        </div>
      ) : null}

      {caps.isAdmin ? (
        <Card>
          <CardHeader className="flex-wrap">
            <div className="min-w-0">
              <CardTitle className="text-sm">{text("خلاصهٔ سازمان", "Organisation overview")}</CardTitle>
              <CardDescription className="mt-1 text-xs">
                {text(
                  "تعداد واقعی حساب‌ها و محتوای ثبت‌شده در سرور.",
                  "Live counts of accounts and content recorded on the server.",
                )}
              </CardDescription>
            </div>
            <Button size="sm" variant="outline" onClick={retryAnalytics}>
              {text("به‌روزرسانی", "Refresh")}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4 border-t border-border">
            {analyticsState === "loading" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Skeleton key={index} className="h-24 w-full" />
                ))}
              </div>
            ) : analyticsState === "denied" ? (
              <ErrorState en={en} denied />
            ) : analyticsState === "error" || !analytics ? (
              <ErrorState en={en} onRetry={retryAnalytics} />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <KpiCard
                    label={text("کاربران", "Users")}
                    value={adminNumber(analytics.users.total, en)}
                    detail={`${adminNumber(analytics.users.active, en)} ${text("فعال", "active")}`}
                    icon={Users}
                    href={adminHref("/users")}
                  />
                  <KpiCard
                    label={text("فرصت‌ها", "Opportunities")}
                    value={adminNumber(analytics.counts.opportunities, en)}
                    detail={text("فرصت ثبت‌شده", "Recorded opportunities")}
                    icon={ClipboardList}
                    href={adminHref("/content")}
                  />
                  <KpiCard
                    label={text("همایش‌ها", "Conferences")}
                    value={adminNumber(analytics.counts.conferences, en)}
                    detail={text("همایش ثبت‌شده", "Recorded conferences")}
                    icon={Inbox}
                    href={adminHref("/content")}
                  />
                  <KpiCard
                    label={text("نیازهای پژوهشی", "Research needs")}
                    value={adminNumber(analytics.counts.research_needs, en)}
                    detail={text("نیاز ثبت‌شده", "Recorded research needs")}
                    icon={ClipboardList}
                    href={adminHref("/content")}
                  />
                  <KpiCard
                    label={text("سازمان‌ها", "Organizations")}
                    value={adminNumber(analytics.counts.organizations, en)}
                    detail={text("سازمان ثبت‌شده", "Recorded organizations")}
                    icon={Building2}
                    href={adminHref("/content")}
                  />
                  <KpiCard
                    label={text("رویدادهای فعالیت", "Audit events")}
                    value={adminNumber(analytics.counts.audit_logs, en)}
                    detail={text("ثبت‌شده در گزارش فعالیت", "Recorded in the activity log")}
                    icon={Activity}
                    href={adminHref("/audit")}
                  />
                </div>
                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold">{text("ترکیب محتوا", "Content mix")}</p>
                    <p className="text-2xs text-muted-foreground">
                      {text("تعداد هر نوع در سرور", "Counts from the server")}
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    {[
                      { label: text("فرصت‌ها", "Opportunities"), value: analytics.content.opportunities, href: "/content" },
                      { label: text("همایش‌ها", "Conferences"), value: analytics.content.conferences, href: "/content" },
                      { label: text("نیازهای پژوهشی", "Research needs"), value: analytics.content.research_needs, href: "/content" },
                      { label: text("سازمان‌ها", "Organizations"), value: analytics.content.organizations, href: "/content" },
                    ].map((item) => {
                      const max = Math.max(1, ...Object.values(analytics.content));
                      return (
                        <Link key={item.label} href={adminHref(item.href)} className="block rounded-md px-1 py-1 hover:bg-background/60">
                          <div className="mb-1 flex items-center justify-between gap-2 text-2xs">
                            <span>{item.label}</span>
                            <bdi dir="ltr">{adminNumber(item.value, en)}</bdi>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-border">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${Math.min(100, (item.value / max) * 100)}%` }}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      {caps.isAdmin && (users.state === "error" || users.state === "denied" || users.state === "expired") ? (
        <Panel
          title={text("آمار کاربران", "User count")}
          description={text("تعداد حساب‌های ثبت‌شده", "Number of registered accounts")}
          href={adminHref("/users")}
          linkLabel={text("کاربران", "Users")}
        >
          <PanelState source={users} en={en} loadingRows={1} />
        </Panel>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
        {caps.isAdmin ? (
          <Panel
            title={text("آخرین فعالیت‌ها", "Recent activity")}
            description={text("رویدادهای ثبت‌شده در گزارش فعالیت", "Events recorded in the activity log")}
            href={adminHref("/audit")}
            linkLabel={text("گزارش کامل", "Full log")}
          >
            {audit.state === "ready" ? (
              (audit.data?.results ?? []).length ? (
                <div className="w-full overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{text("زمان", "Time")}</TableHead>
                        <TableHead>{text("عامل", "Actor")}</TableHead>
                        <TableHead>{text("عملیات", "Action")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(audit.data?.results ?? []).slice(0, 5).map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="whitespace-nowrap text-muted-foreground">
                            {adminDate(row.created_at, en)}
                          </TableCell>
                          <TableCell className="max-w-[10rem] truncate">
                            <bdi dir="auto">{row.actor_username || "—"}</bdi>
                          </TableCell>
                          <TableCell className="max-w-[12rem] truncate">
                            <StatusBadge value={row.action} en={en} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {text("رویدادی برای نمایش نیست.", "No events to show.")}
                </p>
              )
            ) : (
              <PanelState source={audit} en={en} />
            )}
          </Panel>
        ) : null}

        {caps.canUseImports ? (
          <Panel
            title={text("دسته‌های ورود با خطا", "Import batches with errors")}
            description={text("دسته‌هایی که ردیف ناموفق دارند", "Batches that reported failed rows")}
            href={adminHref("/imports")}
            linkLabel={text("ورود گروهی", "Bulk import")}
          >
            {imports.state === "ready" ? (
              errorBatches.length ? (
                <div className="w-full overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{text("دسته", "Batch")}</TableHead>
                        <TableHead>{text("وضعیت", "Status")}</TableHead>
                        <TableHead>{text("ردیف‌های ناموفق", "Failed rows")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {errorBatches.slice(0, 5).map((row) => (
                        <TableRow key={row.id}>
                          <TableCell className="max-w-[12rem] truncate">
                            <bdi dir="ltr">{String(row.id)}</bdi>
                          </TableCell>
                          <TableCell>
                            <StatusBadge value={row.status} en={en} />
                          </TableCell>
                          <TableCell>{adminNumber(Number(row.error_rows), en)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {text("هیچ دسته‌ای با ردیف ناموفق ثبت نشده است.", "No batch has failed rows.")}
                </p>
              )
            ) : (
              <PanelState source={imports} en={en} />
            )}
          </Panel>
        ) : null}
      </div>
    </section>
  );
}
