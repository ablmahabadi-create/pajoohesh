"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, MoreHorizontal, Plus, Search, ShieldCheck, UserCheck, UserX, X } from "lucide-react";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Button } from "@/components/admin/metronic/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/admin/metronic/ui/dropdown-menu";
import { Input } from "@/components/admin/metronic/ui/input";
import { Label } from "@/components/admin/metronic/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/metronic/ui/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/admin/metronic/ui/sheet";
import { Checkbox } from "@/components/admin/metronic/ui/checkbox";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/metronic/ui/table";
import { ErrorState } from "@/components/admin/patterns/error-state";
import { adminDate, adminNumber } from "@/components/admin/patterns/i18n";
import {
  AdminListShell,
  AdminPagination,
  AdminTableEmpty,
  AdminTableFrame,
  AdminTableSkeleton,
} from "@/components/admin/patterns/list";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { useAdminConfirm } from "@/components/admin/patterns/confirm-provider";
import { adminToast } from "@/components/admin/patterns/feedback";
import { useServerList } from "@/components/admin/patterns/server-list";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { ALLOWED_ROLES } from "@/lib/admin-session";
import { bulkStatus, getAssignableRoles, type BulkItem, type ManagedUser } from "@/lib/admin/admin-api";
import { cn } from "@/lib/admin/utils";

type Status = "" | "true" | "false";
type Ordering = "id" | "-id" | "username" | "-username" | "-date_joined" | "-last_login";
type BulkAction = "activate" | "deactivate";

const ORDERINGS: { value: Ordering; fa: string; en: string }[] = [
  { value: "id", fa: "شناسه صعودی", en: "ID ascending" },
  { value: "-id", fa: "شناسه نزولی", en: "ID descending" },
  { value: "username", fa: "نام کاربری A–Z", en: "Username A–Z" },
  { value: "-username", fa: "نام کاربری Z–A", en: "Username Z–A" },
  { value: "-date_joined", fa: "تازه‌ترین حساب‌ها", en: "Newest accounts" },
  { value: "-last_login", fa: "آخرین ورود", en: "Last sign-in" },
];

const BULK_LABEL: Record<BulkItem["status"], { fa: string; en: string; tone: "success" | "outline" | "destructive" }> = {
  eligible: { fa: "مجاز", en: "Can proceed", tone: "success" },
  updated: { fa: "انجام شد", en: "Updated", tone: "success" },
  unchanged: { fa: "بدون تغییر", en: "Unchanged", tone: "outline" },
  forbidden: { fa: "غیرمجاز", en: "Not permitted", tone: "destructive" },
  not_found: { fa: "یافت نشد", en: "Not found", tone: "outline" },
  conflict: { fa: "تعارض نسخه", en: "Version conflict", tone: "outline" },
  error: { fa: "ناموفق", en: "Failed", tone: "destructive" },
};

export default function UsersPage() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { caps, roles: myRoles, isSuperuser } = useAdminAccess();
  const confirm = useAdminConfirm();
  const lang = en ? "en" : "fa";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [selection, setSelection] = useState<number[]>([]);
  const [batchAction, setBatchAction] = useState<BulkAction>("deactivate");
  const [batchPhase, setBatchPhase] = useState<"idle" | "preview" | "result">("idle");
  const [batchResult, setBatchResult] = useState<BulkItem[] | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchUncertain, setBatchUncertain] = useState(false);
  const [roleOptions, setRoleOptions] = useState<string[]>(ALLOWED_ROLES);
  const [review, setReview] = useState<ManagedUser | null>(null);
  const batchLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    getAssignableRoles(undefined, en, controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) {
          setRoleOptions(Array.from(new Set([...ALLOWED_ROLES, ...response.roles.map((role) => role.name)])));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setRoleOptions(ALLOWED_ROLES);
      });
    return () => controller.abort();
  }, [en]);

  const text = (fa: string, english: string) => (en ? english : fa);
  const privileged = isSuperuser || myRoles.includes("Super Admin");
  const role = searchParams.get("groups__name") ?? "";
  const statusParam = searchParams.get("is_active");
  const status: Status = statusParam === "true" || statusParam === "false" ? statusParam : "";
  const orderingParam = searchParams.get("ordering");
  const ordering: Ordering = ORDERINGS.some((item) => item.value === orderingParam) ? (orderingParam as Ordering) : "id";

  const list = useServerList<ManagedUser>({
    endpoint: "/admin/users/",
    params: { groups__name: role, is_active: status, ordering },
    page,
    pageSize: 20,
    refreshKey: refresh,
  });

  const rows = list.data?.results ?? [];
  const visible = search.trim()
    ? rows.filter((user) =>
        [user.username, user.first_name, user.last_name, user.email]
          .some((value) => (value || "").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())),
      )
    : rows;

  function updateFilter(next: { role?: string; status?: Status; ordering?: Ordering }) {
    setPage(1);
    setSelection([]);
    setBatchResult(null);
    setBatchPhase("idle");
    const query = new URLSearchParams(window.location.search);
    if (next.role !== undefined) {
      if (next.role) query.set("groups__name", next.role);
      else query.delete("groups__name");
    }
    if (next.status !== undefined) {
      if (next.status) query.set("is_active", next.status);
      else query.delete("is_active");
    }
    query.set("ordering", next.ordering ?? ordering);
    const qs = query.toString();
    router.replace(`${window.location.pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }

  const allSelected = visible.length > 0 && selection.length === visible.length;

  function toggleRow(id: number) {
    setBatchResult(null);
    setBatchPhase("idle");
    setSelection((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function runBatch(preview: boolean) {
    if (!caps.isAdmin || batchLock.current || batchUncertain || !selection.length) return;
    if (!preview) {
      const accepted = await confirm({
        title: batchAction === "activate" ? text("فعال‌سازی گروهی", "Activate selected") : text("غیرفعال‌سازی گروهی", "Deactivate selected"),
        description: text(
          `این عملیات برای ${adminNumber(selection.length, false)} حساب اجرا شود؟ سرور وضعیت هر حساب را دوباره بررسی می‌کند.`,
          `Apply this to ${adminNumber(selection.length, true)} accounts? The server re-checks each account.`,
        ),
        confirmLabel: text("تأیید عملیات", "Confirm"),
        cancelLabel: text("انصراف", "Cancel"),
        destructive: batchAction === "deactivate",
      });
      if (!accepted) return;
      if (!batchResult?.some((item) => item.status === "eligible")) {
        adminToast.warning(text("حسابی برای اعمال نیست", "No eligible account"));
        return;
      }
    }
    batchLock.current = true;
    setBatchBusy(true);
    try {
      const response = await bulkStatus(selection, batchAction, preview, en);
      const expected = preview
        ? ["eligible", "unchanged", "forbidden", "not_found", "conflict", "error"]
        : ["updated", "unchanged", "forbidden", "not_found", "conflict", "error"];
      const valid =
        Array.isArray(response.results) &&
        response.results.length === selection.length &&
        response.results.every((item, index) => item.id === selection[index] && expected.includes(item.status));
      if (!valid) {
        if (!preview) setBatchUncertain(true);
        throw new Error("response");
      }
      setBatchResult(response.results);
      setBatchPhase(preview ? "preview" : "result");
      if (!preview) {
        setSelection([]);
        setRefresh((value) => value + 1);
        adminToast.success(
          text("عملیات گروهی اجرا شد", "Bulk action completed"),
          text("نتیجهٔ هر حساب در گزارش زیر آمده است.", "The per-account result is listed below."),
        );
      }
    } catch {
      if (!preview) setBatchUncertain(true);
      adminToast.error(
        preview
          ? text("پیش‌نمایش ناموفق بود", "Preview failed")
          : text("نتیجه مشخص نیست", "The result is unknown"),
        preview
          ? text("دوباره تلاش کنید.", "Try again.")
          : text("پیش از تلاش دوباره فهرست را بازخوانی کنید.", "Reload the directory before trying again."),
      );
    } finally {
      batchLock.current = false;
      setBatchBusy(false);
    }
  }

  const filtersActive = Boolean(role || status || search);

  return (
    <AdminListShell
      title={text("فهرست کاربران", "User directory")}
      description={
        list.data
          ? text(
              `${adminNumber(list.data.count, false)} حساب مطابق فیلترهای فعلی.`,
              `${adminNumber(list.data.count, true)} accounts match the current filters.`,
            )
          : text("حساب‌ها و دسترسی‌های پنل مدیریت.", "Panel accounts and their access.")
      }
      toolbar={
        <>
          {filtersActive ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearch("");
                updateFilter({ role: "", status: "", ordering: "id" });
              }}
            >
              <X aria-hidden />
              {text("پاک کردن فیلترها", "Clear filters")}
            </Button>
          ) : null}
          {caps.isAdmin ? (
            <Button asChild size="sm">
              <Link href={`/${lang}/admin/users/new`}>
                <Plus aria-hidden />
                {text("افزودن کاربر", "Add user")}
              </Link>
            </Button>
          ) : null}
        </>
      }
    >
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5 sm:max-w-xs">
          <Label htmlFor="user-search" variant="secondary" className="text-2xs text-muted-foreground">
            {text("جست‌وجو در همین صفحه", "Search this page")}
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" aria-hidden />
            <Input
              id="user-search"
              type="search"
              value={search}
              dir="auto"
              className="ps-8"
              placeholder={text("نام، نام کاربری یا ایمیل…", "Name, username or email…")}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label variant="secondary" className="text-2xs text-muted-foreground">
            {text("نقش", "Role")}
          </Label>
          <Select value={role || "__all__"} onValueChange={(value) => updateFilter({ role: value === "__all__" ? "" : value })}>
            <SelectTrigger size="sm" className="min-w-[10rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{text("همه نقش‌ها", "All roles")}</SelectItem>
              {roleOptions.map((item) => (
                <SelectItem key={item} value={item}>
                  <bdi dir="ltr">{item}</bdi>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label variant="secondary" className="text-2xs text-muted-foreground">
            {text("وضعیت", "Status")}
          </Label>
          <Select
            value={status || "__all__"}
            onValueChange={(value) => updateFilter({ status: (value === "__all__" ? "" : value) as Status })}
          >
            <SelectTrigger size="sm" className="min-w-[8rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{text("همه", "All")}</SelectItem>
              <SelectItem value="true">{text("فعال", "Active")}</SelectItem>
              <SelectItem value="false">{text("غیرفعال", "Inactive")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label variant="secondary" className="text-2xs text-muted-foreground">
            {text("ترتیب", "Sort")}
          </Label>
          <Select value={ordering} onValueChange={(value) => updateFilter({ ordering: value as Ordering })}>
            <SelectTrigger size="sm" className="min-w-[10rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDERINGS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {en ? item.en : item.fa}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {list.state === "denied" ? (
        <ErrorState en={en} denied />
      ) : list.state === "error" || list.state === "expired" ? (
        <ErrorState en={en} onRetry={list.retry} />
      ) : (
        <>
          {caps.isAdmin && visible.length ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
              <label className="flex cursor-pointer items-center gap-2 text-2xs text-muted-foreground">
                <Checkbox
                  checked={allSelected ? true : selection.length ? "indeterminate" : false}
                  disabled={batchBusy || batchUncertain}
                  onCheckedChange={(value) => {
                    setBatchResult(null);
                    setBatchPhase("idle");
                    setSelection(value ? visible.map((user) => user.id) : []);
                  }}
                  aria-label={text("انتخاب همهٔ ردیف‌های این صفحه", "Select all rows on this page")}
                />
                {text("انتخاب همهٔ این صفحه", "Select all on this page")}
              </label>
              <p className="text-2xs text-muted-foreground">
                {text("جست‌وجوی سریع فقط روی ردیف‌های همین صفحه اثر دارد.", "Quick search only filters this page.")}
              </p>
            </div>
          ) : null}

          <AdminTableFrame>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[1%]" />
                <TableHead className="min-w-[14rem]">{text("کاربر", "User")}</TableHead>
                <TableHead className="hidden md:table-cell">{text("نقش‌ها", "Roles")}</TableHead>
                <TableHead className="hidden sm:table-cell">{text("وضعیت", "Status")}</TableHead>
                <TableHead className="hidden xl:table-cell">{text("آخرین ورود", "Last sign-in")}</TableHead>
                <TableHead className="w-[1%] text-end">{text("عملیات", "Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.state === "loading" || list.state === "idle" ? (
                <AdminTableSkeleton rows={8} columns={6} />
              ) : !visible.length ? (
                <AdminTableEmpty colSpan={6}>
                  {search
                    ? text("در این صفحه کاربری با جست‌وجوی شما پیدا نشد.", "No user on this page matches your search.")
                    : text("کاربری با این فیلترها یافت نشد.", "No user matches these filters.")}
                </AdminTableEmpty>
              ) : (
                visible.map((user) => {
                  const name = [user.first_name, user.last_name].filter(Boolean).join(" ").trim() || user.username;
                  const href = `/${lang}/admin/users/${user.id}`;
                  const selected = selection.includes(user.id);
                  return (
                    <TableRow key={user.id} data-state={selected ? "selected" : undefined}>
                      <TableCell>
                        {caps.isAdmin ? (
                          <Checkbox
                            checked={selected}
                            disabled={batchBusy || batchUncertain}
                            onCheckedChange={() => toggleRow(user.id)}
                            aria-label={text(`انتخاب ${name}`, `Select ${name}`)}
                          />
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
                            aria-hidden
                          >
                            {Array.from(name)[0]?.toLocaleUpperCase() ?? "?"}
                          </span>
                          <div className="min-w-0">
                            <Link href={href} className="block truncate text-xs font-medium text-foreground hover:underline">
                              <bdi dir="auto">{name}</bdi>
                            </Link>
                            <span className="block truncate text-2xs text-muted-foreground" dir="ltr">
                              {user.email || user.username}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {user.roles.length ? (
                            user.roles.map((item) => (
                              <Badge key={item} variant="secondary" appearance="light" size="sm">
                                <bdi dir="ltr">{item}</bdi>
                              </Badge>
                            ))
                          ) : (
                            <span className="text-2xs text-muted-foreground">{text("بدون نقش", "No role")}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <StatusBadge value={user.is_active ? "active" : "inactive"} en={en} />
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-2xs text-muted-foreground xl:table-cell">
                        {adminDate(user.last_login, en)}
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => setReview(user)}>
                            {text("بازبینی", "Review")}
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="sm"
                                mode="icon"
                                variant="ghost"
                                aria-label={text(`عملیات ${name}`, `Actions for ${name}`)}
                              >
                                <MoreHorizontal aria-hidden />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>{text("عملیات حساب", "Account actions")}</DropdownMenuLabel>
                              <DropdownMenuItem asChild>
                                <Link href={href}>{text("پروندهٔ کامل", "Open full profile")}</Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setReview(user)}>
                                {text("بازبینی سریع", "Quick review")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </AdminTableFrame>

          <AdminPagination
            page={page}
            totalPages={list.totalPages}
            count={list.data?.count}
            en={en}
            onPageChange={(next) => {
              setSelection([]);
              setBatchResult(null);
              setBatchPhase("idle");
              setPage(next);
            }}
          />
        </>
      )}

      {selection.length ? (
        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-lg">
          <Badge variant="primary" appearance="light" size="lg">
            <bdi>
              {adminNumber(selection.length, en)} {text("انتخاب‌شده", "selected")}
            </bdi>
          </Badge>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={batchAction === "activate" ? "primary" : "ghost"}
              onClick={() => {
                setBatchAction("activate");
                setBatchResult(null);
                setBatchPhase("idle");
              }}
            >
              <UserCheck aria-hidden />
              {text("فعال‌سازی", "Activate")}
            </Button>
            <Button
              size="sm"
              variant={batchAction === "deactivate" ? "primary" : "ghost"}
              onClick={() => {
                setBatchAction("deactivate");
                setBatchResult(null);
                setBatchPhase("idle");
              }}
            >
              <UserX aria-hidden />
              {text("غیرفعال‌سازی", "Deactivate")}
            </Button>
          </div>
          <div className="ms-auto flex items-center gap-1.5">
            <Button size="sm" variant="ghost" disabled={batchBusy} onClick={() => setSelection([])}>
              {text("لغو انتخاب", "Clear")}
            </Button>
            <Button size="sm" variant="outline" disabled={batchBusy || batchUncertain} onClick={() => void runBatch(true)}>
              {batchBusy && batchPhase === "idle" ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {text("مرور", "Review")}
            </Button>
            {batchResult && batchPhase === "preview" ? (
              <Button
                size="sm"
                disabled={batchBusy || batchUncertain || !batchResult.some((item) => item.status === "eligible")}
                onClick={() => void runBatch(false)}
              >
                {text("تأیید عملیات", "Confirm")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {batchResult ? (
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="mb-2 text-xs font-semibold">
            {batchPhase === "preview" ? text("نتیجهٔ بررسی مجوز هر حساب", "Per-account eligibility") : text("نتیجهٔ هر حساب", "Per-account result")}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {batchResult.map((item) => (
              <li key={item.id}>
                <Badge variant={BULK_LABEL[item.status].tone} appearance="light" size="sm">
                  <bdi dir="ltr">#{item.id}</bdi>
                  <span aria-hidden>·</span>
                  {en ? BULK_LABEL[item.status].en : BULK_LABEL[item.status].fa}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {batchUncertain ? (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-2xs text-warning">
          {text(
            "نتیجهٔ این عملیات مشخص نیست؛ پیش از تلاش دوباره فهرست را بازخوانی کنید.",
            "The result is unknown; reload the directory before trying again.",
          )}
        </p>
      ) : null}

      <Sheet open={review !== null} onOpenChange={(open) => (!open ? setReview(null) : undefined)}>
        <SheetContent side={en ? "right" : "left"} className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{text("بازبینی سریع", "Quick review")}</SheetTitle>
            <SheetDescription>
              {text("اطلاعات همین ردیف از نتایج فعلی.", "Details from the current results.")}
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-3 overflow-y-auto">
            {review ? (
              <>
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground" aria-hidden>
                    {Array.from([review.first_name, review.last_name].filter(Boolean).join(" ") || review.username)[0]?.toLocaleUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      <bdi dir="auto">{[review.first_name, review.last_name].filter(Boolean).join(" ") || review.username}</bdi>
                    </p>
                    <p className="truncate text-2xs text-muted-foreground" dir="ltr">
                      {review.email || review.username}
                    </p>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-2xs">
                  <div>
                    <dt className="text-muted-foreground">{text("وضعیت", "Status")}</dt>
                    <dd className="pt-1">
                      <StatusBadge value={review.is_active ? "active" : "inactive"} en={en} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{text("تاریخ عضویت", "Joined")}</dt>
                    <dd className="pt-1">{adminDate(review.date_joined, en)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">{text("نقش‌ها", "Roles")}</dt>
                    <dd className="flex flex-wrap gap-1 pt-1">
                      {review.roles.length ? (
                        review.roles.map((item) => (
                          <Badge key={item} variant="secondary" appearance="light" size="sm">
                            <bdi dir="ltr">{item}</bdi>
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted-foreground">{text("بدون نقش", "No role")}</span>
                      )}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  <Button asChild size="sm">
                    <Link href={`/${lang}/admin/users/${review.id}`}>
                      <ShieldCheck aria-hidden />
                      {text("پروندهٔ کامل", "Full profile")}
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setReview(null)}>
                    {text("بستن", "Close")}
                  </Button>
                </div>
                {!privileged && (review.roles.includes("Admin") || review.roles.includes("Super Admin")) ? (
                  <p className={cn("text-2xs text-muted-foreground")}>
                    {text(
                      "این حساب نقش مدیریتی دارد؛ تغییر آن فقط با Super Admin ممکن است.",
                      "This account holds an administrative role; only a Super Admin can change it.",
                    )}
                  </p>
                ) : null}
              </>
            ) : null}
          </SheetBody>
        </SheetContent>
      </Sheet>
    </AdminListShell>
  );
}
