"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from "@/components/admin/metronic/ui/alert";
import { Button } from "@/components/admin/metronic/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/admin/metronic/ui/card";
import { Checkbox } from "@/components/admin/metronic/ui/checkbox";
import { Input } from "@/components/admin/metronic/ui/input";
import { Label } from "@/components/admin/metronic/ui/label";
import { adminToast } from "@/components/admin/patterns/feedback";
import { useAdminConfirm } from "@/components/admin/patterns/confirm-provider";
import { cn } from "@/lib/admin/utils";
import { ALLOWED_ROLES } from "@/lib/admin-session";
import {
  ApiError,
  createUser,
  fieldErrors,
  setUserActive,
  setUserRoles,
  updateUser,
  type ManagedUser,
} from "@/lib/admin/admin-api";

type Mode = "create" | "edit";

type Values = {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
};

const EMPTY: Values = { username: "", email: "", first_name: "", last_name: "", password: "" };

export type UserFormProps = {
  mode: Mode;
  en: boolean;
  user?: ManagedUser;
  /** Roles the signed-in operator is allowed to grant. */
  grantableRoles: string[];
  /** Whether the operator may edit this account at all. */
  canEdit: boolean;
  onSaved?: (user: ManagedUser) => void;
  onCreated?: (id: number) => void;
};

/**
 * Shared create/edit form for a managed account.
 *
 * The server is the authority on validation, so the form keeps its own field
 * errors from the DRF envelope and never assumes a write succeeded: after a
 * PATCH it uses the returned record, and role/status changes are confirmed
 * through the Metronic dialog before they are sent.
 */
export function UserForm({ mode, en, user, grantableRoles, canEdit, onSaved, onCreated }: UserFormProps) {
  const confirm = useAdminConfirm();
  const [values, setValues] = useState<Values>(() =>
    user
      ? {
          username: user.username,
          email: user.email ?? "",
          first_name: user.first_name ?? "",
          last_name: user.last_name ?? "",
          password: "",
        }
      : EMPTY,
  );
  const [roles, setRoles] = useState<string[]>(user?.roles ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingRoles, setPendingRoles] = useState<string | null>(null);

  const text = (fa: string, english: string) => (en ? english : fa);
  const privileged = grantableRoles.includes("Super Admin");

  function setField(key: keyof Values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    setFailure("");
  }

  async function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    setErrors({});
    setFailure("");
    try {
      const created = await createUser(
        {
          username: values.username.trim(),
          email: values.email.trim(),
          first_name: values.first_name,
          last_name: values.last_name,
          roles,
          password: values.password,
        },
        en,
      );
      adminToast.success(text("حساب ساخته شد", "Account created"), values.username.trim());
      onCreated?.(created.id);
    } catch (error) {
      applyError(error);
    } finally {
      setSaving(false);
    }
  }

  async function submitEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!user || !canEdit || saving) return;
    setSaving(true);
    setErrors({});
    setFailure("");
    try {
      const next = await updateUser(
        user.id,
        { first_name: values.first_name, last_name: values.last_name, email: values.email.trim() },
        en,
      );
      adminToast.success(text("اطلاعات ذخیره شد", "Details saved"), next.username);
      onSaved?.(next);
    } catch (error) {
      applyError(error);
    } finally {
      setSaving(false);
    }
  }

  function applyError(error: unknown) {
    if (error instanceof ApiError) {
      const details = fieldErrors((error.details as { error?: { details?: unknown } })?.error?.details ?? error.details);
      setErrors(details);
      setFailure(error.message);
    } else {
      setFailure(error instanceof Error ? error.message : String(error));
    }
    adminToast.error(text("ذخیره انجام نشد", "Could not save"));
  }

  async function toggleRole(role: string, next: boolean) {
    if (!user || !canEdit || saving) return;
    const accepted = await confirm({
      title: next ? text("افزودن نقش", "Grant role") : text("حذف نقش", "Remove role"),
      description: next
        ? text(
            `نقش «${role}» به ${user.username} داده شود؟ دسترسی این حساب تغییر می‌کند.`,
            `Grant “${role}” to ${user.username}? This changes what the account can do.`,
          )
        : text(
            `نقش «${role}» از ${user.username} گرفته شود؟ دسترسی این حساب تغییر می‌کند.`,
            `Remove “${role}” from ${user.username}? This changes what the account can do.`,
          ),
      confirmLabel: next ? text("افزودن", "Grant") : text("حذف", "Remove"),
      cancelLabel: text("انصراف", "Cancel"),
      destructive: !next,
    });
    if (!accepted) return;
    const previous = roles;
    const wanted = next ? [...roles, role] : roles.filter((item) => item !== role);
    setRoles(wanted);
    setPendingRoles(role);
    try {
      const updated = await setUserRoles(user.id, wanted, en);
      setRoles(updated.roles);
      adminToast.success(text("نقش‌ها به‌روز شد", "Roles updated"), updated.username);
      onSaved?.(updated);
    } catch (error) {
      setRoles(previous);
      adminToast.error(
        text("تغییر نقش انجام نشد", "Could not change the role"),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setPendingRoles(null);
    }
  }

  async function toggleStatus() {
    if (!user || !canEdit || saving) return;
    const activating = !user.is_active;
    const accepted = await confirm({
      title: activating ? text("فعال‌سازی حساب", "Activate account") : text("غیرفعال‌سازی حساب", "Deactivate account"),
      description: activating
        ? text(`دسترسی ${user.username} به حساب بازگردد؟`, `Restore access for ${user.username}?`)
        : text(`دسترسی ${user.username} به حساب قطع شود؟`, `Block access for ${user.username}?`),
      confirmLabel: activating ? text("فعال‌سازی", "Activate") : text("غیرفعال‌سازی", "Deactivate"),
      cancelLabel: text("انصراف", "Cancel"),
      destructive: !activating,
    });
    if (!accepted) return;
    setSaving(true);
    try {
      const updated = await setUserActive(user.id, activating, en);
      adminToast.success(
        activating ? text("حساب فعال شد", "Account activated") : text("حساب غیرفعال شد", "Account deactivated"),
        updated.username,
      );
      onSaved?.(updated);
    } catch (error) {
      adminToast.error(
        text("تغییر وضعیت انجام نشد", "Could not change the status"),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setSaving(false);
    }
  }

  const fields: { key: keyof Values; label: string; type?: string; dir?: "ltr"; autoComplete?: string; required?: boolean }[] =
    mode === "create"
      ? [
          { key: "username", label: text("نام کاربری", "Username"), dir: "ltr", required: true, autoComplete: "off" },
          { key: "email", label: text("ایمیل", "Email"), type: "email", dir: "ltr", autoComplete: "off" },
          { key: "first_name", label: text("نام", "First name") },
          { key: "last_name", label: text("نام خانوادگی", "Last name") },
          { key: "password", label: text("گذرواژه اولیه", "Initial password"), type: "password", dir: "ltr", required: true, autoComplete: "new-password" },
        ]
      : [
          { key: "first_name", label: text("نام", "First name") },
          { key: "last_name", label: text("نام خانوادگی", "Last name") },
          { key: "email", label: text("ایمیل", "Email"), type: "email", dir: "ltr" },
        ];

  return (
    <form onSubmit={mode === "create" ? submitCreate : submitEdit} noValidate className="space-y-4">
      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle className="text-sm">{text("اطلاعات حساب", "Account details")}</CardTitle>
            <CardDescription className="mt-1 text-xs">
              {mode === "create"
                ? text("حساب مستقیماً ساخته می‌شود؛ ایمیل دعوت ارسال نمی‌شود.", "The account is created directly; no invitation email is sent.")
                : text("اطلاعات هویتی و ارتباطی کاربر را ویرایش کنید.", "Edit the account’s identity and contact details.")}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 border-t border-border md:grid-cols-2">
          {mode === "create" ? (
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <Label variant="secondary" className="text-2xs text-muted-foreground">
                {text("نام کاربری (پس از ساخت قابل تغییر نیست)", "Username (cannot change after creation)")}
              </Label>
              <Input
                value={values.username}
                dir="ltr"
                autoComplete="off"
                disabled={saving}
                aria-invalid={!!errors.username}
                onChange={(event) => setField("username", event.target.value)}
              />
              {errors.username ? <p className="text-2xs text-destructive">{errors.username}</p> : null}
            </div>
          ) : null}
          {fields
            .filter((field) => field.key !== "username")
            .map((field) => (
              <div key={field.key} className="flex flex-col gap-1.5">
                <Label variant="secondary" className="text-2xs text-muted-foreground">
                  {field.label}
                </Label>
                <Input
                  type={field.type ?? "text"}
                  value={values[field.key]}
                  dir={field.dir}
                  autoComplete={field.autoComplete}
                  disabled={saving}
                  aria-invalid={!!errors[field.key]}
                  onChange={(event) => setField(field.key, event.target.value)}
                />
                {errors[field.key] ? <p className="text-2xs text-destructive">{errors[field.key]}</p> : null}
              </div>
            ))}
        </CardContent>
        <CardFooter className="justify-between gap-2 border-t border-border">
          <p className="text-2xs text-muted-foreground">
            {mode === "create"
              ? text("نام کاربری و گذرواژه الزامی‌اند.", "Username and password are required.")
              : text("تغییر ایمیل ممکن است نیاز به تأیید مجدد داشته باشد.", "Changing the email may require re-verification.")}
          </p>
          <Button type="submit" disabled={saving || !canEdit}>
            {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {text("ذخیره", "Save")}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle className="text-sm">{text("نقش‌ها و دسترسی", "Roles and access")}</CardTitle>
            <CardDescription className="mt-1 text-xs">
              {text(
                "هر تغییر نقش توسط سرور بررسی می‌شود و در گزارش فعالیت ثبت می‌گردد.",
                "Every role change is checked by the server and written to the activity log.",
              )}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 border-t border-border">
          {(mode === "create" ? grantableRoles : ALLOWED_ROLES).map((role) => {
            const checked = roles.includes(role);
            const restricted = !privileged && (role === "Admin" || role === "Super Admin");
            const disabled = saving || !canEdit || restricted || pendingRoles !== null || mode === "create" && !grantableRoles.includes(role);
            return (
              <label
                key={role}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2 transition-colors hover:bg-muted/50",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                <Checkbox
                  checked={checked}
                  disabled={disabled}
                  aria-label={role}
                  onCheckedChange={(value) => {
                    if (mode === "create") {
                      setRoles((current) =>
                        value ? [...current, role] : current.filter((item) => item !== role),
                      );
                      return;
                    }
                    void toggleRole(role, Boolean(value));
                  }}
                />
                <span className="flex-1 text-xs">
                  <bdi dir="ltr">{role}</bdi>
                </span>
                {checked ? <Check className="size-3.5 text-primary" aria-hidden /> : null}
              </label>
            );
          })}
          <p className="pt-1 text-2xs text-muted-foreground">
            {text(
              "دادن یا گرفتن نقش‌های Super Admin و Admin فقط با Super Admin ممکن است.",
              "Only a Super Admin can grant or remove the Super Admin and Admin roles.",
            )}
          </p>
        </CardContent>
        {mode === "edit" && user ? (
          <CardFooter className="flex-wrap justify-between gap-2 border-t border-border">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-2xs font-medium",
                  user.is_active ? "bg-[var(--color-success-soft)] text-[var(--color-success-accent)]" : "bg-muted text-muted-foreground",
                )}
              >
                {user.is_active ? text("فعال", "Active") : text("غیرفعال", "Inactive")}
              </span>
              <span className="text-2xs text-muted-foreground">
                {text("تغییر وضعیت دسترسی کاربر را قطع یا وصل می‌کند.", "Changing the status blocks or restores access.")}
              </span>
            </div>
            <Button
              type="button"
              variant={user.is_active ? "destructive" : "outline"}
              size="sm"
              disabled={saving || !canEdit}
              onClick={() => void toggleStatus()}
            >
              {user.is_active ? text("غیرفعال‌سازی حساب", "Deactivate account") : text("فعال‌سازی حساب", "Activate account")}
            </Button>
          </CardFooter>
        ) : null}
      </Card>

      {failure ? (
        <Alert variant="destructive" appearance="light" icon="destructive">
          <AlertIcon>
            <AlertTitle>{text("عملیات ناموفق بود", "The operation failed")}</AlertTitle>
          </AlertIcon>
          <AlertContent>
            <AlertDescription className="whitespace-pre-line text-2xs">{failure}</AlertDescription>
          </AlertContent>
        </Alert>
      ) : null}
    </form>
  );
}
