"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Plus, Search, ShieldCheck, Users } from "lucide-react";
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
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/metronic/ui/table";
import { useAdminConfirm } from "@/components/admin/patterns/confirm-provider";
import { adminToast } from "@/components/admin/patterns/feedback";
import { ErrorState } from "@/components/admin/patterns/error-state";
import {
  AdminListShell,
  AdminPagination,
  AdminTableEmpty,
  AdminTableFrame,
  AdminTableSkeleton,
} from "@/components/admin/patterns/list";
import { adminNumber } from "@/components/admin/patterns/i18n";
import { useServerList } from "@/components/admin/patterns/server-list";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import {
  deleteRole,
  duplicateRole,
  type ManagedRole,
} from "@/lib/admin/admin-api";
import { RoleForm } from "./role-form";

type View = "cards" | "table";

type DirectoryProps = {
  en: boolean;
};

export function RoleDirectory({ en }: DirectoryProps) {
  const router = useRouter();
  const { caps, isSuperuser } = useAdminAccess();
  const confirm = useAdminConfirm();
  const lang = en ? "en" : "fa";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("cards");
  const [refresh, setRefresh] = useState(0);
  const [editing, setEditing] = useState<"new" | ManagedRole | null>(null);
  const [duplicating, setDuplicating] = useState<ManagedRole | null>(null);
  const [deleting, setDeleting] = useState<ManagedRole | null>(null);

  const text = (fa: string, english: string) => (en ? english : fa);
  const canManage = caps.isAdmin || isSuperuser;

  const list = useServerList<ManagedRole>({
    endpoint: "/admin/roles/",
    params: { search: search.trim() || undefined },
    page,
    pageSize: 20,
    refreshKey: refresh,
  });

  const rows = list.data?.results ?? [];

  function openRole(id: number) {
    router.push(`/${lang}/admin/roles/${id}`);
  }

  async function confirmDelete(role: ManagedRole) {
    const accepted = await confirm({
      title: text("حذف نقش", "Delete role"),
      description: text(
        `نقش «${role.name}» حذف شود؟ این عمل قابل بازگشت نیست.`,
        `Delete the role “${role.name}”? This cannot be undone.`,
      ),
      confirmLabel: text("حذف", "Delete"),
      cancelLabel: text("انصراف", "Cancel"),
      destructive: true,
    });
    if (!accepted) return;
    try {
      await deleteRole(role.id, role.version ?? 1, en);
      adminToast.success(text("نقش حذف شد", "Role deleted"), role.name);
      setDeleting(null);
      setRefresh((value) => value + 1);
    } catch (error) {
      adminToast.error(text("حذف نقش ناموفق بود", "Could not delete the role"), error instanceof Error ? error.message : String(error));
      setDeleting(null);
    }
  }

  async function confirmDuplicate(role: ManagedRole, name: string) {
    try {
      const created = await duplicateRole(role.id, { name, version: role.version ?? 1 }, en);
      adminToast.success(text("نقش تکرار شد", "Role duplicated"), created.name);
      setDuplicating(null);
      setRefresh((value) => value + 1);
    } catch (error) {
      adminToast.error(text("تکرار نقش ناموفق بود", "Could not duplicate the role"), error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <>
      <AdminListShell
        title={text("نقش‌ها", "Roles")}
        description={
          list.data
            ? text(
                `${adminNumber(list.data.count, false)} گروه مطابق فیلترهای فعلی.`,
                `${adminNumber(list.data.count, true)} groups match the current filters.`,
              )
            : text("گروه‌های دسترسی و اعضای آن‌ها.", "Access groups and their members.")
        }
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-accent p-1" role="group" aria-label={text("نمایش", "View")}>
              <Button type="button" size="sm" variant={view === "cards" ? "primary" : "ghost"} aria-pressed={view === "cards"} onClick={() => setView("cards")}>
                <ShieldCheck className="size-3.5" aria-hidden />
                {text("کارت‌ها", "Cards")}
              </Button>
              <Button type="button" size="sm" variant={view === "table" ? "primary" : "ghost"} aria-pressed={view === "table"} onClick={() => setView("table")}>
                <Users className="size-3.5" aria-hidden />
                {text("جدول", "Table")}
              </Button>
            </div>
            {canManage ? (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus aria-hidden />
                {text("افزودن نقش", "Add role")}
              </Button>
            ) : null}
          </div>
        }
      >
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5 sm:max-w-xs">
            <Label htmlFor="role-search" variant="secondary" className="text-2xs text-muted-foreground">
              {text("جست‌وجوی نقش‌ها", "Search roles")}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" aria-hidden />
              <Input
                id="role-search"
                type="search"
                value={search}
                className="ps-8"
                placeholder={text("نام نقش…", "Role name…")}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>

        {list.state === "denied" ? (
          <ErrorState en={en} denied />
        ) : list.state === "error" || list.state === "expired" ? (
          <ErrorState en={en} onRetry={list.retry} />
        ) : (
          <>
            {view === "cards" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {list.state === "loading" || list.state === "idle" ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="h-40 animate-pulse rounded-xl border border-border bg-muted/40" />
                  ))
                ) : rows.length ? (
                  rows.map((role) => (
                    <RoleCard
                      key={role.id}
                      role={role}
                      en={en}
                      canManage={canManage}
                      onOpen={() => openRole(role.id)}
                      onEdit={() => setEditing(role)}
                      onDuplicate={() => setDuplicating(role)}
                      onDelete={() => setDeleting(role)}
                    />
                  ))
                ) : (
                  <div className="col-span-full">
                    <AdminTableEmpty colSpan={3}>
                      {search
                        ? text("نقشی با این جست‌وجو پیدا نشد.", "No role matches this search.")
                        : text("نقشی برای نمایش نیست.", "There are no roles to show.")}
                    </AdminTableEmpty>
                  </div>
                )}
              </div>
            ) : (
              <AdminTableFrame>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[16rem]">{text("نقش", "Role")}</TableHead>
                    <TableHead className="hidden md:table-cell">{text("نوع", "Type")}</TableHead>
                    <TableHead className="hidden sm:table-cell">{text("اعضا", "Members")}</TableHead>
                    <TableHead className="hidden max-w-[22rem] truncate text-2xs text-muted-foreground xl:table-cell">
                      {text("توضیحات", "Description")}
                    </TableHead>
                    <TableHead className="w-[1%] text-end">{text("عملیات", "Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.state === "loading" || list.state === "idle" ? (
                    <AdminTableSkeleton rows={8} columns={5} />
                  ) : rows.length ? (
                    rows.map((role) => (
                      <TableRow key={role.id}>
                        <TableCell>
                          <button
                            type="button"
                            className="max-w-full cursor-pointer text-start text-xs font-medium text-foreground hover:underline"
                            onClick={() => openRole(role.id)}
                          >
                            <bdi dir="auto">{role.name}</bdi>
                          </button>
                          <span className="mt-0.5 block truncate text-2xs text-muted-foreground">
                            {role.description || "—"}
                          </span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {role.system ? (
                            <Badge variant="outline" appearance="light" size="sm">
                              {text("سیستمی", "System")}
                            </Badge>
                          ) : (
                            <Badge variant="secondary" appearance="light" size="sm">
                              {text("ساختار دست‌یافته", "Custom")}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {adminNumber(role.member_count, en)} {text("عضو", "member")}
                        </TableCell>
                        <TableCell className="hidden max-w-[22rem] truncate text-2xs text-muted-foreground xl:table-cell">
                          {role.description || "—"}
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="outline" onClick={() => openRole(role.id)}>
                              {text("جزئیات", "Details")}
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm" mode="icon" variant="ghost" aria-label={text(`عملیات ${role.name}`, `Actions for ${role.name}`)}>
                                  <MoreHorizontal aria-hidden />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel>{text("عملیات نقش", "Role actions")}</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => openRole(role.id)}>
                                  {text("مشاهدهٔ جزئیات", "View details")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setEditing(role)}
                                  disabled={!canManage || role.system || role.version === null}
                                >
                                  {text("ویرایش", "Edit")}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDuplicating(role)}
                                  disabled={!canManage || role.system || role.version === null}
                                >
                                  {text("تکرار", "Duplicate")}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => setDeleting(role)}
                                  disabled={!canManage || role.system || role.version === null}
                                >
                                  {text("حذف", "Delete")}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <AdminTableEmpty colSpan={5}>
                      {text("نقشی برای نمایش نیست.", "There are no roles to show.")}
                    </AdminTableEmpty>
                  )}
                </TableBody>
              </AdminTableFrame>
            )}

            <AdminPagination
              page={page}
              totalPages={list.totalPages}
              count={list.data?.count}
              en={en}
              onPageChange={setPage}
            />
          </>
        )}

        {search ? (
          <p className="text-2xs text-muted-foreground">
            <button type="button" className="underline" onClick={() => setSearch("")}>
              {text("پاک کردن جست‌وجو", "Clear search")}
            </button>
          </p>
        ) : null}
      </AdminListShell>

      <RoleForm
        open={editing !== null}
        mode={editing === "new" ? "create" : "edit"}
        en={en}
        role={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => setRefresh((value) => value + 1)}
      />

      <DuplicateRoleForm
        open={duplicating !== null}
        role={duplicating}
        en={en}
        onClose={() => setDuplicating(null)}
        onConfirm={confirmDuplicate}
      />

      <DeleteRoleDialog
        open={deleting !== null}
        role={deleting}
        en={en}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

function RoleCard({
  role,
  en,
  canManage,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  role: ManagedRole;
  en: boolean;
  canManage: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const text = (fa: string, english: string) => (en ? english : fa);
  const editable = canManage && !role.system && role.version !== null;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <button type="button" className="min-w-0 text-start" onClick={onOpen}>
          <p className="truncate text-sm font-semibold">
            <bdi dir="auto">{role.name}</bdi>
          </p>
          <p className="mt-0.5 text-2xs text-muted-foreground">
            {role.system ? text("گروه سیستمی", "System group") : text("گروه ساخت‌داری", "Custom group")}
          </p>
        </button>
        <Badge variant={role.system ? "outline" : "secondary"} appearance="light" size="sm">
          {`${adminNumber(role.member_count, en)} ${text("عضو", "members")}`}
        </Badge>
      </div>
      <p className="line-clamp-2 text-2xs leading-relaxed text-muted-foreground">
        {role.description || text("توضیحی ثبت نشده است.", "No description provided.")}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        <Button size="sm" variant="outline" onClick={onOpen}>
          {text("جزئیات", "Details")}
        </Button>
        <Button size="sm" variant="ghost" onClick={onEdit} disabled={!editable}>
          {text("ویرایش", "Edit")}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDuplicate} disabled={!editable}>
          {text("تکرار", "Duplicate")}
        </Button>
        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDelete} disabled={!editable}>
          {text("حذف", "Delete")}
        </Button>
      </div>
    </div>
  );
}

function DuplicateRoleForm({
  open,
  role,
  en,
  onClose,
  onConfirm,
}: {
  open: boolean;
  role: ManagedRole | null;
  en: boolean;
  onClose: () => void;
  onConfirm: (role: ManagedRole, name: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  useEffect(() => {
    if (open && role) setName(`${role.name}-copy`);
  }, [open, role]);
  if (!open || !role) return null;
  return (
    <dialog
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-role-title"
      className="fixed inset-0 z-50 grid place-items-center bg-navy/40 p-4"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="w-full max-w-md space-y-3 rounded-xl bg-card p-5 shadow-xl"
        onSubmit={async (event) => {
          event.preventDefault();
          await onConfirm(role, name.trim());
        }}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <h2 id="duplicate-role-title" className="text-sm font-semibold">
          {en ? "Duplicate role" : "تکرار نقش"}
        </h2>
        <p className="text-2xs text-muted-foreground">
          {en
            ? `A copy of “${role.name}” will be created. Choose a new name.`
            : `یک نسخه از «${role.name}» ساخته می‌شود. نام جدید را انتخاب کنید.`}
        </p>
        <label className="block">
          <span className="mb-1 block text-2xs text-muted-foreground">{en ? "New name" : "نام جدید"}</span>
          <input
            value={name}
            maxLength={150}
            required
            autoFocus
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {en ? "Cancel" : "انصراف"}
          </Button>
          <Button type="submit" size="sm">
            {en ? "Duplicate" : "تکرار"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}

function DeleteRoleDialog({
  open,
  role,
  en,
  onClose,
  onConfirm,
}: {
  open: boolean;
  role: ManagedRole | null;
  en: boolean;
  onClose: () => void;
  onConfirm: (role: ManagedRole) => Promise<void>;
}) {
  if (!open || !role) return null;
  return (
    <dialog
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-role-title"
      className="fixed inset-0 z-50 grid place-items-center bg-navy/40 p-4"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm space-y-3 rounded-xl bg-card p-5 shadow-xl">
        <h2 id="delete-role-title" className="text-sm font-semibold">
          {en ? "Delete role" : "حذف نقش"}
        </h2>
        <p className="text-2xs text-muted-foreground">
          {en ? `${role.name} will be deleted permanently.` : `${role.name} دائماً حذف خواهد شد.`}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            {en ? "Cancel" : "انصراف"}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              void onConfirm(role);
              onClose();
            }}
          >
            {en ? "Delete" : "حذف"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
