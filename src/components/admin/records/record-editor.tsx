"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  Check,
  FileClock,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Alert, AlertDescription, AlertContent, AlertTitle } from "@/components/admin/metronic/ui/alert";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Button } from "@/components/admin/metronic/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/metronic/ui/card";
import { Input } from "@/components/admin/metronic/ui/input";
import { Label } from "@/components/admin/metronic/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/metronic/ui/select";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/admin/metronic/ui/tabs";
import { Textarea } from "@/components/admin/metronic/ui/textarea";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { adminDate, adminNumber } from "@/components/admin/patterns/i18n";
import { adminToast } from "@/components/admin/patterns/feedback";
import { useAdminConfirm } from "@/components/admin/patterns/confirm-provider";
import {
  AdminJsonDetails,
  AdminTableEmpty,
  AdminTableFrame,
  AdminTableSkeleton,
} from "@/components/admin/patterns/list";
import type { AdminCapabilities } from "@/lib/admin-roles";
import {
  buildPayload,
  editorialRequest,
  fetchEditData,
  fetchFormFields,
  fetchRevisions,
  fieldValue,
  recordTitle,
  type EditorialField,
  type EditorialRow,
} from "@/lib/admin/editorial";
import { cn } from "@/lib/admin/utils";

type Load = {
  fields: EditorialField[];
  current: EditorialRow | null;
  revisions: EditorialRow[];
};

export type RecordEditorProps = {
  resource: string;
  resourceLabel: string;
  row: EditorialRow | null;
  caps: AdminCapabilities;
  en: boolean;
  onClose: () => void;
  onSaved: () => void;
};

/**
 * Create / edit surface for the editorial resources.
 *
 * It keeps the proven server contract (`form-fields`, `edit-data`, `revisions`,
 * `If-Match` versioning and the workflow actions) and renders it with the
 * Metronic form, tab and card components. Nothing is written unless the user
 * saves and the server accepts the payload.
 */
export function RecordEditor({ resource, resourceLabel, row, caps, en, onClose, onSaved }: RecordEditorProps) {
  const confirm = useAdminConfirm();
  const [load, setLoad] = useState<Load | null>(null);
  const [failure, setFailure] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const text = useCallback((fa: string, english: string) => (en ? english : fa), [en]);

  useEffect(() => {
    let active = true;
    const id = row?.id;
    Promise.all([
      fetchFormFields(resource, en),
      id === undefined ? Promise.resolve(null) : fetchEditData(resource, id, en),
      id === undefined || !["opportunities", "conferences"].includes(resource)
        ? Promise.resolve([])
        : fetchRevisions(resource, id, en),
    ])
      .then(([fields, current, revisions]) => {
        if (!active) return;
        const next: Record<string, string> = {};
        for (const field of fields) next[field.name] = fieldValue(current?.[field.name]);
        setValues(next);
        setLoad({ fields, current, revisions });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setFailure(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
    };
  }, [resource, row?.id, en]);

  const live = load?.current?.publication_status === "published";
  const workflow = ["opportunities", "conferences"].includes(resource);
  const baseline = load?.current;
  const dirty = load
    ? load.fields.some((field) => (values[field.name] ?? "") !== fieldValue(baseline?.[field.name]))
    : false;

  const title = load?.current ? recordTitle(load.current) : `${text("افزودن", "New")} ${resourceLabel}`;

  function setValue(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function close() {
    if (busy) return;
    onClose();
  }

  async function save() {
    if (!load || busy) return;
    setBusy(true);
    setFailure("");
    try {
      const payload = buildPayload(load.fields, load.current ?? ({} as EditorialRow), values);
      if (load.current && !Object.keys(payload).length) {
        adminToast.info(text("تغییری ثبت نشد", "Nothing changed"));
        return;
      }
      const path = load.current
        ? `${resource}/${load.current.id}/`
        : `${resource}/`;
      const method = load.current && !live ? "PATCH" : "POST";
      const body = live ? { payload } : payload;
      await editorialRequest(path, {
        method,
        body: live ? body : payload,
        version: load.current?.version,
        en,
      });
      adminToast.success(
        live ? text("تغییرات برای بررسی ارسال شد", "Revision proposed") : text("ذخیره شد", "Saved"),
        title,
      );
      onSaved();
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setFailure(message.startsWith("JSON:") ? text("ساختار JSON یکی از فیلدها معتبر نیست", "One field contains invalid JSON") : message);
      adminToast.error(text("ذخیره انجام نشد", "Could not save"), title);
    } finally {
      setBusy(false);
    }
  }

  async function runAction(label: string, route: string, body?: unknown, options: { destructive?: boolean; method?: string } = {}) {
    if (!load?.current || busy) return;
    const accepted = await confirm({
      title: label,
      description: `${title} — ${text("این عملیات روی سرور ثبت می‌شود.", "This action is recorded by the server.")}`,
      confirmLabel: label,
      cancelLabel: text("انصراف", "Cancel"),
      destructive: options.destructive,
    });
    if (!accepted) return;
    setBusy(true);
    setFailure("");
    try {
      await editorialRequest(`${resource}/${load.current.id}/${route}`, {
        method: options.method ?? "POST",
        body,
        version: load.current.version,
        en,
      });
      adminToast.success(label, title);
      onSaved();
      onClose();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
      adminToast.error(label, text("عملیات ناموفق بود", "The action failed"));
    } finally {
      setBusy(false);
    }
  }

  const requiredFields = load?.fields.filter((field) => field.required && !field.nullable) ?? [];

  if (failure && !load) {
    return (
      <div className="space-y-3">
        <Alert variant="destructive" appearance="light" icon="destructive">
          <AlertTitle>{text("بارگذاری فرم انجام نشد", "Could not load the form")}</AlertTitle>
          <AlertDescription className="whitespace-pre-line">{failure}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={close}>
          {text("بستن", "Close")}
        </Button>
      </div>
    );
  }

  if (!load) {
    return (
      <div className="space-y-3" role="status" aria-label={text("در حال بارگذاری فرم", "Loading the form")}>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <Card className="gap-0">
        <CardHeader className="flex-wrap items-start gap-2">
          <div className="min-w-0">
            <CardTitle className="truncate text-sm">{title}</CardTitle>
            <p className="mt-1 text-2xs text-muted-foreground">
              {resourceLabel}
              {load.current ? ` · #${String(load.current.id)}` : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {load.current?.publication_status ? (
              <StatusBadge value={String(load.current.publication_status)} en={en} />
            ) : null}
            {load.current?.review_status ? (
              <StatusBadge value={String(load.current.review_status)} en={en} />
            ) : null}
            {typeof load.current?.version === "number" ? (
              <Badge variant="secondary" appearance="light" size="sm">
                <bdi>v{adminNumber(load.current.version, en)}</bdi>
              </Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2 border-t border-border py-3">
          <Button onClick={() => void save()} disabled={busy || !dirty}>
            <Save aria-hidden />
            {live ? text("ارسال تغییرات برای بررسی", "Propose revision") : text("ذخیره", "Save")}
          </Button>
          <Button variant="outline" onClick={close} disabled={busy}>
            {text("بازگشت به فهرست", "Back to list")}
          </Button>
          {dirty ? (
            <span className="text-2xs text-muted-foreground">{text("تغییرات ذخیره‌نشده", "Unsaved changes")}</span>
          ) : null}
        </CardContent>
      </Card>

      {failure ? (
        <Alert variant="destructive" appearance="light" icon="destructive">
          <AlertTitle>{text("عملیات ناموفق بود", "The operation failed")}</AlertTitle>
          <AlertDescription className="whitespace-pre-line text-2xs">{failure}</AlertDescription>
        </Alert>
      ) : null}

      <Tabs defaultValue="fields">
        <TabsList variant="line">
          <TabsTrigger value="fields">{text("اطلاعات", "Details")}</TabsTrigger>
          {workflow && load.current ? (
            <TabsTrigger value="workflow">{text("گردش کار", "Workflow")}</TabsTrigger>
          ) : null}
          {workflow && load.current ? (
            <TabsTrigger value="revisions">
              {text("نسخه‌ها", "Revisions")}
              {load.revisions.length ? ` (${adminNumber(load.revisions.length, en)})` : ""}
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="fields" className="space-y-3">
          {requiredFields.length ? (
            <p className="text-2xs text-muted-foreground">
              {text("فیلدهای ستاره‌دار الزامی‌اند.", "Starred fields are required.")}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {load.fields.map((field) => (
              <FieldControl
                key={field.name}
                field={field}
                value={values[field.name] ?? ""}
                disabled={busy}
                onChange={(value) => setValue(field.name, value)}
              />
            ))}
          </div>
        </TabsContent>

        {workflow && load.current ? (
          <TabsContent value="workflow" className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="review-notes" variant="secondary" className="text-2xs text-muted-foreground">
                {text("یادداشت بازبین", "Reviewer note")}
              </Label>
              <Textarea
                id="review-notes"
                rows={3}
                value={notes}
                disabled={busy}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={text("دلیل تصمیم را بنویسید…", "Explain the decision…")}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {!live && caps.canReview ? (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void runAction(text("تأیید", "Approve"), "review/", { review_status: "approved", review_notes: notes })
                    }
                  >
                    <Check aria-hidden />
                    {text("تأیید", "Approve")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void runAction(text("نیاز به اصلاح", "Request changes"), "review/", {
                        review_status: "needs_revision",
                        review_notes: notes,
                      })
                    }
                  >
                    <RotateCcw aria-hidden />
                    {text("نیاز به اصلاح", "Request changes")}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void runAction(text("رد", "Reject"), "review/", { review_status: "rejected", review_notes: notes }, { destructive: true })
                    }
                  >
                    <X aria-hidden />
                    {text("رد", "Reject")}
                  </Button>
                </>
              ) : null}
              {!live && caps.canPublish && ["approved", "reviewed"].includes(String(load.current.review_status ?? "")) ? (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void runAction(text("انتشار", "Publish"), "publish/")}
                >
                  <ShieldCheck aria-hidden />
                  {text("انتشار", "Publish")}
                </Button>
              ) : null}
              {live && caps.canPublish ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void runAction(text("بایگانی", "Archive"), "archive/", undefined, { destructive: true })}
                >
                  <Archive aria-hidden />
                  {text("بایگانی", "Archive")}
                </Button>
              ) : null}
              {caps.canDeleteDraft && load.current.publication_status === "draft" && !load.revisions.length ? (
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void runAction(text("حذف پیش‌نویس", "Delete draft"), "", undefined, { destructive: true, method: "DELETE" })
                  }
                >
                  <Trash2 aria-hidden />
                  {text("حذف پیش‌نویس", "Delete draft")}
                </Button>
              ) : null}
            </div>
            {resource === "conference-indexings" && load.current ? (
              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                {caps.canReview && String(load.current.verification_status) !== "independently_verified" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void runAction(text("تأیید مستقل نمایه", "Verify indexing"), "verify/", {
                        verification_status: "independently_verified",
                      })
                    }
                  >
                    {text("تأیید مستقل نمایه", "Verify indexing")}
                  </Button>
                ) : null}
                {caps.canEdit ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void runAction(text("حذف نمایه", "Delete indexing"), "", undefined, { destructive: true, method: "DELETE" })
                    }
                  >
                    {text("حذف نمایه", "Delete indexing")}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </TabsContent>
        ) : null}

        {workflow && load.current ? (
          <TabsContent value="revisions" className="space-y-3">
            {!load.revisions.length ? (
              <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
                <FileClock className="mx-auto mb-2 size-4" aria-hidden />
                {text("نسخه‌ای برای این رکورد ثبت نشده است.", "No revision has been recorded for this record.")}
              </p>
            ) : (
              <ul className="space-y-3">
                {load.revisions.map((revision) => {
                  const revisionPath = `revisions/${String(revision.id)}/`;
                  return (
                    <li key={String(revision.id)} className="rounded-lg border border-border p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge value={String(revision.status)} en={en} />
                          <Badge variant="secondary" appearance="light" size="sm">
                            <bdi>v{adminNumber(Number(revision.base_version ?? 0), en)}</bdi>
                          </Badge>
                          <span className="text-2xs text-muted-foreground">{adminDate(String(revision.created_at ?? ""), en)}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {caps.canReview && revision.status === "draft" ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    text("تأیید نسخه", "Approve revision"),
                                    `${revisionPath}review/`,
                                    { review_status: "approved", review_notes: notes },
                                  )
                                }
                              >
                                {text("تأیید نسخه", "Approve revision")}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    text("رد نسخه", "Reject revision"),
                                    `${revisionPath}review/`,
                                    { review_status: "rejected", review_notes: notes },
                                    { destructive: true },
                                  )
                                }
                              >
                                {text("رد نسخه", "Reject revision")}
                              </Button>
                            </>
                          ) : null}
                          {caps.canPublish && revision.status === "approved" ? (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => void runAction(text("انتشار نسخه", "Publish revision"), `${revisionPath}publish/`)}
                            >
                              {text("انتشار نسخه", "Publish revision")}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                      {revision.review_notes ? (
                        <p className="mt-2 whitespace-pre-line text-xs text-muted-foreground">{String(revision.review_notes)}</p>
                      ) : null}
                      <AdminJsonDetails
                        className="mt-2"
                        en={en}
                        summary={text("مشاهدهٔ محتوای نسخه", "Show revision payload")}
                        value={revision.payload}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}

function FieldControl({
  field,
  value,
  disabled,
  onChange,
}: {
  field: EditorialField;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const id = `field-${field.name}`;
  const required = field.required && !field.nullable;
  const label = (
    <Label htmlFor={id} variant="secondary" className="text-2xs text-muted-foreground">
      <bdi dir="auto">{field.label}</bdi>
      <span className="ms-1 font-mono text-[0.625rem] opacity-70" dir="ltr">
        {field.name}
      </span>
      {required ? <span className="ms-1 text-destructive">*</span> : null}
    </Label>
  );
  const wrap = cn("flex flex-col gap-1.5", field.kind === "long" || field.kind === "json" ? "lg:col-span-2" : "");

  if (field.choices?.length) {
    return (
      <div className={wrap}>
        {label}
        <Select value={value || "__empty__"} disabled={disabled} onValueChange={(next) => onChange(next === "__empty__" ? "" : next)}>
          <SelectTrigger id={id} size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.nullable ? <SelectItem value="__empty__">—</SelectItem> : null}
            {field.choices.map(([key, choiceLabel]) => (
              <SelectItem key={String(key)} value={String(key)}>
                {choiceLabel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (field.kind === "long" || field.kind === "json") {
    return (
      <div className={wrap}>
        {label}
        <Textarea
          id={id}
          rows={field.kind === "json" ? 5 : 4}
          value={value}
          disabled={disabled}
          dir={field.kind === "json" ? "ltr" : undefined}
          className={field.kind === "json" ? "font-mono text-xs" : undefined}
          placeholder={field.kind === "json" ? "JSON" : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    );
  }

  return (
    <div className={wrap}>
      {label}
      <Input
        id={id}
        type={field.kind === "date" ? "date" : "text"}
        value={value}
        disabled={disabled}
        dir={field.kind === "iso" || field.kind === "id" || field.kind === "date" ? "ltr" : undefined}
        placeholder={field.kind === "iso" ? "ISO 8601" : field.kind === "id" ? "ID" : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
