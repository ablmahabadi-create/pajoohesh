"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  LockKeyhole,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Button } from "@/components/admin/metronic/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/admin/metronic/ui/card";
import { Checkbox } from "@/components/admin/metronic/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/metronic/ui/dialog";
import { Input } from "@/components/admin/metronic/ui/input";
import { Label } from "@/components/admin/metronic/ui/label";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/admin/metronic/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/admin/metronic/ui/tabs";
import { useAdminConfirm } from "@/components/admin/patterns/confirm-provider";
import { adminToast } from "@/components/admin/patterns/feedback";
import { ErrorState } from "@/components/admin/patterns/error-state";
import { adminDate, adminNumber } from "@/components/admin/patterns/i18n";
import {
  AdminTableEmpty,
  AdminTableFrame,
  AdminTableSkeleton,
} from "@/components/admin/patterns/list";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { setAdminPageTitle } from "@/components/admin/metronic/layout/AdminLayoutProvider";
import { RoleForm } from "@/components/admin/roles/role-form";
import {
  changeMembership,
  getPermissionCatalog,
  getRole,
  getRoleCapabilities,
  getRolePermissions,
  listRoleMembers,
  searchEligibleMembers,
  setRolePermissions,
  type ManagedRole,
  type Page,
  type PermissionCatalogItem,
  type RoleCapabilities,
  type RoleMember,
} from "@/lib/admin/admin-api";
import { cn } from "@/lib/admin/utils";

type LoadState = "loading" | "ready" | "forbidden" | "missing" | "error";

type RoleDetailProps = {
  id: string;
  en: boolean;
  lang: "fa" | "en";
};

export default function RoleDetailPage() {
  const params = useParams();
  const pathname = usePathname() || "";
  const en = pathname.startsWith("/en/");
  const lang = en ? "en" : "fa";
  const id = String(params.id);
  return <RoleDetail key={id} id={id} en={en} lang={lang} />;
}

function RoleDetail({ id, en, lang }: RoleDetailProps) {
  const confirm = useAdminConfirm();
  const [role, setRole] = useState<ManagedRole | null>(null);
  const [capabilities, setCapabilities] = useState<RoleCapabilities | null>(null);
  const [permissions, setPermissions] = useState<{ version: number; permissions: string[] } | null>(null);
  const [catalog, setCatalog] = useState<PermissionCatalogItem[] | null>(null);
  const [members, setMembers] = useState<Page<RoleMember> | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const [membersPage, setMembersPage] = useState(1);
  const [membersRefresh, setMembersRefresh] = useState(0);
  const [state, setState] = useState<LoadState>("loading");
  const [membersState, setMembersState] = useState<"idle" | "loading" | "ready" | "error">("loading");
  const [memberError, setMemberError] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState<Page<RoleMember> | null>(null);
  const [memberSearching, setMemberSearching] = useState(false);
  const [memberErrorSearch, setMemberErrorSearch] = useState("");
  const [assigning, setAssigning] = useState<number | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);

  const text = useCallback((fa: string, english: string) => (en ? english : fa), [en]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getRole(id, en, controller.signal),
      getRoleCapabilities(id, en, controller.signal),
      getRolePermissions(id, en, controller.signal),
      getPermissionCatalog(en, controller.signal),
    ])
      .then(([roleData, capabilitiesData, permissionsData, catalogData]) => {
        if (controller.signal.aborted) return;
        setRole(roleData);
        setCapabilities(capabilitiesData);
        setPermissions(permissionsData);
        setSelected(permissionsData.permissions);
        setCatalog(catalogData);
        setState("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = error instanceof Error && "status" in error ? Number(error.status) : 500;
        setState(status === 403 ? "forbidden" : status === 404 ? "missing" : "error");
      });
    return () => controller.abort();
  }, [id, en, refreshToken]);

  useEffect(() => {
    if (state !== "ready" || !role) return;
    setAdminPageTitle(`/${lang}/admin/roles/${role.id}`, role.name);
  }, [role, lang, state]);

  useEffect(() => {
    if (state !== "ready" || !role) return;
    const controller = new AbortController();
    listRoleMembers(role.id, membersPage, en, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setMembers(data);
        setMembersState("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setMemberError(error instanceof Error ? error.message : String(error));
        setMembersState("error");
      });
    return () => controller.abort();
  }, [id, role, membersPage, en, state, membersRefresh]);

  useEffect(() => {
    if (!addOpen) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchEligibleMembers(id, { search: memberSearch.trim() }, en)
        .then((data) => {
          if (controller.signal.aborted) return;
          setMemberResults(data);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setMemberErrorSearch(error instanceof Error ? error.message : String(error));
          setMemberResults(null);
        })
        .finally(() => {
          if (!controller.signal.aborted) setMemberSearching(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [addOpen, id, memberSearch, en]);

  const lockedPermissions = useMemo(() => {
    if (!permissions || !catalog) return [];
    const allowed = new Set(catalog.filter((item) => item.delegable).map((item) => item.codename));
    return permissions.permissions.filter((code) => !allowed.has(code));
  }, [catalog, permissions]);

  const canManagePermissions = Boolean(capabilities?.can_manage_permissions && permissions && !lockedPermissions.length);
  const canAssign = Boolean(capabilities?.can_assign_members);
  const canRemove = Boolean(capabilities?.can_remove_members);

  async function savePermissions() {
    if (!role || !permissions || !canManagePermissions) return;
    setSavingPermissions(true);
    try {
      const updated = await setRolePermissions(
        role.id,
        { version: permissions.version, permissions: selected },
        en,
      );
      setPermissions(updated);
      setRefreshToken((value) => value + 1);
      adminToast.success(text("دسترسی‌ها ذخیره شد", "Permissions saved"), role.name);
    } catch (error) {
      adminToast.error(
        text("ذخیرهٔ دسترسی‌ها ناموفق بود", "Could not save permissions"),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setSavingPermissions(false);
    }
  }

  async function assignMember(user: RoleMember) {
    if (!role || assigning !== null) return;
    const accepted = await confirm({
      title: text("افزودن عضو", "Add member"),
      description: text(
        `نقش «${role.name}» به ${user.username} داده شود؟`,
        `Grant the role “${role.name}” to ${user.username}?`,
      ),
      confirmLabel: text("افزودن", "Add"),
      cancelLabel: text("انصراف", "Cancel"),
    });
    if (!accepted) return;
    setAssigning(user.id);
    try {
      const result = await changeMembership(
        role.id,
        { user_id: user.id, operation: "assign", version: role.version ?? 1 },
        en,
      );
      setRole((current) => (current ? { ...current, version: result.version } : current));
      setPermissions((current) => (current ? { ...current, version: result.version } : current));
      setMembersPage(1);
      setMembersRefresh((value) => value + 1);
      setAddOpen(false);
      setMemberSearch("");
      setMemberResults(null);
      adminToast.success(text("عضو اضافه شد", "Member added"), user.username);
    } catch (error) {
      adminToast.error(
        text("افزودن عضو ناموفق بود", "Could not add the member"),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setAssigning(null);
    }
  }

  async function removeMember(member: RoleMember) {
    if (!role || removing !== null) return;
    const accepted = await confirm({
      title: text("حذف عضو", "Remove member"),
      description: text(
        `نقش «${role.name}» از ${member.username} گرفته شود؟`,
        `Remove the role “${role.name}” from ${member.username}?`,
      ),
      confirmLabel: text("حذف", "Remove"),
      cancelLabel: text("انصراف", "Cancel"),
      destructive: true,
    });
    if (!accepted) return;
    setRemoving(member.id);
    try {
      const result = await changeMembership(
        role.id,
        { user_id: member.id, operation: "revoke", version: role.version ?? 1 },
        en,
      );
      setRole((current) => (current ? { ...current, version: result.version } : current));
      setPermissions((current) => (current ? { ...current, version: result.version } : current));
      setMembersRefresh((value) => value + 1);
      adminToast.success(text("عضو حذف شد", "Member removed"), member.username);
    } catch (error) {
      adminToast.error(
        text("حذف عضو ناموفق بود", "Could not remove the member"),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setRemoving(null);
    }
  }

  function retry() {
    setState("loading");
    setRefreshToken((value) => value + 1);
  }

  function openAdd() {
    setAddOpen(true);
    setMemberSearch("");
    setMemberResults(null);
    setMemberErrorSearch("");
    setMemberSearching(true);
  }

  function closeAdd() {
    setAddOpen(false);
    setMemberSearching(false);
  }

  function searchMemberChange(value: string) {
    setMemberSearch(value);
    setMemberErrorSearch("");
    setMemberSearching(true);
  }

  if (state === "loading") {
    return (
      <div className="space-y-3" role="status" aria-label={text("در حال دریافت نقش", "Loading the role")}>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (state !== "ready" || !role || !capabilities || !permissions || !catalog) {
    const denied = state === "forbidden";
    return (
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${lang}/admin/roles`}>
            <ArrowLeft aria-hidden />
            {text("بازگشت به نقش‌ها", "Back to roles")}
          </Link>
        </Button>
        <ErrorState
          en={en}
          denied={denied}
          title={
            denied
              ? text("دسترسی مجاز نیست", "Access denied")
              : state === "missing"
                ? text("نقش پیدا نشد", "Role not found")
                : text("دریافت نقش ناموفق بود", "Could not load the role")
          }
          description={
            denied
              ? text("این نقش برای نقش شما قابل مدیریت نیست.", "This role is not manageable by your role.")
              : state === "missing"
                ? text("این نقش حذف شده یا شناسهٔ آن معتبر نیست.", "The role was removed or the id is invalid.")
                : text("اتصال یا پاسخ سرور ناموفق بود.", "The request or the server response failed.")
          }
          onRetry={state === "error" ? retry : undefined}
        />
      </div>
    );
  }

  const editable = capabilities.can_edit;
  const name = role.name;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${lang}/admin/roles`}>
            <ArrowLeft aria-hidden />
            {text("بازگشت به نقش‌ها", "Back to roles")}
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-1.5">
          {capabilities.is_system ? (
            <Badge variant="outline" appearance="light" size="lg">
              {text("سیستمی", "System")}
            </Badge>
          ) : null}
          {capabilities.is_protected ? (
            <Badge variant="destructive" appearance="light" size="lg">
              {text("حفاظت‌شده", "Protected")}
            </Badge>
          ) : null}
          {capabilities.can_edit ? (
            <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
              <RotateCcw aria-hidden />
              {text("ویرایش مشخصات", "Edit details")}
            </Button>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader className="flex-wrap">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-base font-semibold text-secondary-foreground" aria-hidden>
              <ShieldCheck className="size-5" />
            </span>
            <div className="min-w-0">
              <CardTitle className="truncate text-base">
                <bdi dir="auto">{name}</bdi>
              </CardTitle>
              <CardDescription className="mt-0.5">
                {role.description || text("توضیحی ثبت نشده است.", "No description provided.")}
              </CardDescription>
            </div>
          </div>
          <Badge variant="secondary" appearance="light" size="lg">
            v{role.version ?? "—"}
          </Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 border-t border-border md:grid-cols-4">
          <Fact label={text("اعضا", "Members")} value={`${adminNumber(role.member_count, en)}`} />
          <Fact label={text("نسخه", "Version")} value={String(role.version ?? "—")} />
          <Fact label={text("تاریخ ساخت", "Created")} value={adminDate(role.created_at, en, false)} />
          <Fact label={text("آخرین به‌روزرسانی", "Updated")} value={adminDate(role.updated_at, en)} />
        </CardContent>
      </Card>

      {capabilities.restriction_reasons.length ? (
        <ErrorState
          en={en}
          denied={false}
          title={text("محدودیت‌های این نقش", "Role restrictions")}
          description={capabilities.restriction_reasons
            .map((reason) => (en ? reasonLabelEn(reason) : reasonLabel(reason)))
            .join(" · ")}
          className="my-0"
        />
      ) : null}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{text("نمای کلی", "Overview")}</TabsTrigger>
          <TabsTrigger value="permissions">{text("دسترسی‌ها", "Permissions")}</TabsTrigger>
          <TabsTrigger value="members">{text("اعضا", "Members")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{text("امکانات دسترسی", "Access capabilities")}</CardTitle>
              <CardDescription>
                {text("این‌ها مجوزهای سرور برای این نقش هستند؛ تغییر آنها در تب دسترسی‌ها انجام شود.", "These are the server permissions for this role; change them in the permissions tab.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Capability label={text("ویرایش نقش", "Edit role")} value={capabilities.can_edit} en={en} />
              <Capability label={text("تکرار نقش", "Duplicate role")} value={capabilities.can_duplicate} en={en} />
              <Capability label={text("حذف نقش", "Delete role")} value={capabilities.can_delete} en={en} />
              <Capability label={text("مدیریت دسترسی‌ها", "Manage permissions")} value={capabilities.can_manage_permissions} en={en} />
              <Capability label={text("افزودن عضو", "Add member")} value={capabilities.can_assign_members} en={en} />
              <Capability label={text("حذف عضو", "Remove member")} value={capabilities.can_remove_members} en={en} />
              <Capability label={text("مشاهدهٔ اعضا", "View members")} value={capabilities.can_view_members} en={en} />
              <Capability label={text("مشاهدهٔ دسترسی‌ها", "View permissions")} value={capabilities.can_view_permissions} en={en} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{text("گروه‌های مؤثر", "Effective groups")}</CardTitle>
            </CardHeader>
            <CardContent>
              {role.effective_roles?.length ? (
                <div className="flex flex-wrap gap-1">
                  {role.effective_roles.map((item) => (
                    <Badge key={item} variant="secondary" appearance="light" size="sm">
                      <bdi dir="ltr">{item}</bdi>
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-2xs text-muted-foreground">{text("گروه مؤثری ثبت نشده است.", "No effective group is recorded.")}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-3">
          <Card>
            <CardHeader className="flex-wrap">
              <div className="min-w-0">
                <CardTitle className="text-sm">{text("دسترسی‌های نقش", "Role permissions")}</CardTitle>
                <CardDescription>
                  {text(
                    "فقط مجوزهای قابل تفویض توسط شما انتخاب‌پذیر است. تغییرات در نسخهٔ نقش ذخیره می‌شود.",
                    "Only permissions you can delegate are selectable. Changes are saved against the role version.",
                  )}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" appearance="light" size="sm">
                  v{permissions.version}
                </Badge>
                <Button size="sm" onClick={() => void savePermissions()} disabled={!canManagePermissions || savingPermissions}>
                  {savingPermissions ? <Loader2 className="animate-spin" aria-hidden /> : null}
                  {text("ذخیرهٔ دسترسی‌ها", "Save permissions")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 border-t border-border">
              {lockedPermissions.length ? (
                <ErrorState
                  en={en}
                  denied={false}
                  title={text("دسترسی‌های خارج از تفویض", "Permissions outside delegation")}
                  description={text(
                    "این مجوزها در این نقش هستند اما شما نمی‌توانید آنها را تغییر دهید؛ ذخیرهٔ مهارتی فعال نیست.",
                    "These permissions are assigned to this role but you cannot change them; saving is disabled.",
                  )}
                  className="my-0"
                />
              ) : null}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {catalog.map((item) => {
                  const checked = selected.includes(item.codename);
                  const disabled = !item.delegable;
                  return (
                    <label
                      key={item.codename}
                      className={cn(
                        "flex items-start gap-2.5 rounded-md border border-border px-3 py-2",
                        disabled && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        disabled={disabled || !capabilities.can_manage_permissions}
                        onCheckedChange={(value) =>
                          setSelected((current) =>
                            value ? [...current, item.codename] : current.filter((code) => code !== item.codename),
                          )
                        }
                        aria-label={item.name}
                      />
                      <span className="min-w-0">
                        <span className="block text-xs font-medium">{item.name}</span>
                        <span className="mt-0.5 block truncate font-mono text-2xs text-muted-foreground" dir="ltr">
                          {item.codename}
                        </span>
                      </span>
                      {disabled ? <LockKeyhole className="ms-auto size-3.5 shrink-0 text-muted-foreground" aria-hidden /> : null}
                    </label>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="members" className="space-y-3">
          <Card>
            <CardHeader className="flex-wrap">
              <div className="min-w-0">
                <CardTitle className="text-sm">{text("اعمال", "Members")}</CardTitle>
                <CardDescription>
                  {text(
                    `${adminNumber(role.member_count, false)} عضو در این نقش.`,
                    `${adminNumber(role.member_count, true)} members in this role.`,
                  )}
                </CardDescription>
              </div>
              <Button size="sm" disabled={!canAssign} onClick={openAdd}>
                <Plus aria-hidden />
                {text("افزودن عضو", "Add member")}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 border-t border-border">
              {membersState === "loading" ? (
                <AdminTableSkeleton rows={6} columns={4} />
              ) : membersState === "error" ? (
                <ErrorState en={en} onRetry={() => setMembersRefresh((value) => value + 1)} description={memberError || undefined} />
              ) : members?.results.length ? (
                <>
                  <AdminTableFrame>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[14rem]">{text("کاربر", "User")}</TableHead>
                        <TableHead className="hidden sm:table-cell">{text("نام کاربری", "Username")}</TableHead>
                        <TableHead className="hidden md:table-cell">{text("وضعیت", "Status")}</TableHead>
                        <TableHead className="w-[1%] text-end">{text("عملیات", "Actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.results.map((member) => (
                        <TableRow key={member.id}>
                          <TableCell>
                            <p className="text-xs font-medium">
                              <bdi dir="auto">
                                {[member.first_name, member.last_name].filter(Boolean).join(" ") || member.username}
                              </bdi>
                            </p>
                            <p className="text-2xs text-muted-foreground" dir="ltr">
                              {member.username}
                            </p>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell font-mono text-2xs" dir="ltr">
                            #{member.id}
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <StatusBadge value={member.is_active ? "active" : "inactive"} en={en} />
                          </TableCell>
                          <TableCell className="text-end">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              disabled={!canRemove || removing === member.id}
                              onClick={() => void removeMember(member)}
                            >
                              {removing === member.id ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
                              {text("حذف", "Remove")}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </AdminTableFrame>
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!members.previous}
                      onClick={() => setMembersPage((value) => Math.max(1, value - 1))}
                    >
                      {text("قبلی", "Previous")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!members.next}
                      onClick={() => setMembersPage((value) => value + 1)}
                    >
                      {text("بعدی", "Next")}
                    </Button>
                  </div>
                </>
              ) : (
                <AdminTableEmpty colSpan={4}>
                  {text("این نقش هنوز عضو ندارد.", "This role has no members yet.")}
                </AdminTableEmpty>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <RoleForm
        open={editOpen}
        mode="edit"
        en={en}
        role={role}
        onClose={() => setEditOpen(false)}
        onSaved={() => setRefreshToken((value) => value + 1)}
      />

      <Dialog open={addOpen} onOpenChange={(open) => (open ? openAdd() : closeAdd())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{text("افزودن عضو", "Add member")}</DialogTitle>
            <DialogDescription>
              {text("حساب فعال و غیرمدیری که قبلاً در این نقش نیست.", "An active non-managerial account not already in this role.")}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="member-search" variant="secondary">
                {text("جست‌وجوی کاربر", "Search users")}
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" aria-hidden />
                <Input
                  id="member-search"
                  type="search"
                  value={memberSearch}
                  className="ps-8"
                  placeholder={text("نام، نام کاربری…", "Name, username…")}
                  onChange={(event) => searchMemberChange(event.target.value)}
                />
              </div>
            </div>
            {memberErrorSearch ? <p className="text-2xs text-destructive">{memberErrorSearch}</p> : null}
            {memberSearching ? <Skeleton className="h-16 w-full" /> : null}
            {!memberSearching && memberResults?.results.length ? (
              <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-border p-1">
                {memberResults.results.map((user) => (
                  <div key={user.id} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">
                        <bdi dir="auto">
                          {[user.first_name, user.last_name].filter(Boolean).join(" ") || user.username}
                        </bdi>
                      </p>
                      <p className="truncate text-2xs text-muted-foreground" dir="ltr">
                        @{user.username}
                      </p>
                    </div>
                    <Button size="sm" disabled={assigning !== null} onClick={() => void assignMember(user)}>
                      {assigning === user.id ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Plus aria-hidden />}
                      {text("افزودن", "Add")}
                    </Button>
                  </div>
                ))}
              </div>
            ) : !memberSearching ? (
              <p className="py-4 text-center text-2xs text-muted-foreground">
                {memberResults
                  ? text("هیچ کاربری یافت نشد.", "No users found.")
                  : text("برای جست‌وجو شروع کنید.", "Start typing to search.")}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                {text("بستن", "Close")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-2xs text-muted-foreground">{label}</p>
      <p className="truncate text-xs font-medium">{value}</p>
    </div>
  );
}

function Capability({ label, value, en }: { label: string; value: boolean; en: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
      <span className="text-xs">{label}</span>
      <Badge variant={value ? "success" : "outline"} appearance="light" size="sm">
        {value ? (en ? "Allowed" : "مجاز") : en ? "Not allowed" : "مجاز نیست"}
      </Badge>
    </div>
  );
}

function reasonLabel(reason: string): string {
  switch (reason) {
    case "protected_or_unmanaged":
      return "نقش سیستمی/مدیریت‌نشده است";
    case "outside_authority":
      return "صلاحیت مدیریتی شما برای این نقش کافی نیست";
    case "has_members":
      return "نقش اعضای غیرفعال/فعال دارد";
    case "permissions_not_delegable":
      return "دسترسی‌های غیرقابل تفویض دارد";
    default:
      return reason;
  }
}

function reasonLabelEn(reason: string): string {
  switch (reason) {
    case "protected_or_unmanaged":
      return "System/unmanaged role";
    case "outside_authority":
      return "Outside your management authority";
    case "has_members":
      return "Role has members";
    case "permissions_not_delegable":
      return "Contains non-delegable permissions";
    default:
      return reason;
  }
}
