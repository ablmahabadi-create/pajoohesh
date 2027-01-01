"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Alert, AlertContent, AlertDescription, AlertIcon, AlertTitle } from "@/components/admin/metronic/ui/alert";
import { Button } from "@/components/admin/metronic/ui/button";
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
import { Textarea } from "@/components/admin/metronic/ui/textarea";
import { adminToast } from "@/components/admin/patterns/feedback";
import { ApiError, createRole, fieldErrors, updateRole, type ManagedRole } from "@/lib/admin/admin-api";

export type RoleFormMode = "create" | "edit";

export type RoleFormProps = {
  open: boolean;
  mode: RoleFormMode;
  en: boolean;
  role?: ManagedRole | null;
  onClose: () => void;
  onSaved: () => void;
};

/**
 * Create/edit form for a custom role.
 *
 * `version` is required by the backend for every update; the list row is the
 * client's authority for the current version, and any stale write fails loudly
 * instead of overwriting a newer role.
 */
export function RoleForm({ open, mode, en, role, onClose, onSaved }: RoleFormProps) {
  if (!open) return null;
  return <RoleFormBody key={`${mode}:${role?.id ?? "new"}`} mode={mode} en={en} role={role} onClose={onClose} onSaved={onSaved} />;
}

function RoleFormBody({ mode, en, role, onClose, onSaved }: Omit<RoleFormProps, "open">) {
  const [name, setName] = useState(role?.name ?? "");
  const [displayName, setDisplayName] = useState(role?.display_name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);

  const text = (fa: string, english: string) => (en ? english : fa);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setErrors({});
    setFailure("");
    try {
      if (mode === "create") {
        await createRole({ name: name.trim(), description: description.trim() }, en);
        adminToast.success(text("نقش ساخته شد", "Role created"), name.trim());
      } else {
        if (!role) return;
        await updateRole(role.id, { name: name.trim(), description: description.trim(), version: role.version ?? 1 }, en);
        adminToast.success(text("نقش به‌روزرسانی شد", "Role updated"), name.trim());
      }
      onSaved();
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(fieldErrors(error.details));
        setFailure(error.message);
      } else {
        setFailure(error instanceof Error ? error.message : String(error));
      }
      adminToast.error(text("ذخیره نقش ناموفق بود", "Could not save the role"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value && !saving) onClose();
      }}
    >
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {mode === "create"
                ? text("افزودن نقش", "Add role")
                : text("ویرایش نقش", "Edit role")}
            </DialogTitle>
            <DialogDescription>
              {text(
                "نام نقش ۱ تا ۱۵۰ نویسه و غیر از گروه‌های سیستمی است.",
                "The role name must be 1–150 characters and must not reuse a system group.",
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="role-name" variant="secondary">
              {text("نام نقش", "Role name")}
            </Label>
            <Input
              id="role-name"
              value={name}
              maxLength={150}
              autoFocus
              disabled={saving}
              aria-invalid={!!errors.name}
              onChange={(event) => {
                setName(event.target.value);
                setErrors((current) => ({ ...current, name: "" }));
                setFailure("");
              }}
            />
            {errors.name ? <p className="text-2xs text-destructive">{errors.name}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role-display-name" variant="secondary">
              {text("نام نمایشی", "Display name")}
            </Label>
            <Input
              id="role-display-name"
              value={displayName}
              maxLength={200}
              disabled={saving}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role-description" variant="secondary">
              {text("توضیحات", "Description")}
            </Label>
            <Textarea
              id="role-description"
              value={description}
              maxLength={2000}
              rows={3}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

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

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>
              {text("انصراف", "Cancel")}
            </Button>
            <Button type="submit" size="sm" disabled={saving || !name.trim()}>
              {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
              {text(mode === "create" ? "افزودن" : "ذخیره", mode === "create" ? "Create" : "Save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
