"use client";

import { useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/admin/metronic/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/admin/metronic/ui/sheet";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/admin/metronic/ui/table";
import { ErrorState } from "@/components/admin/patterns/error-state";
import { adminDate, adminNumber } from "@/components/admin/patterns/i18n";
import {
  AdminListShell,
  AdminPagination,
  AdminSearchInput,
  AdminTableEmpty,
  AdminTableFrame,
  AdminTableSkeleton,
} from "@/components/admin/patterns/list";
import { StatusBadge } from "@/components/admin/patterns/status-badge";
import { useAdminConfirm } from "@/components/admin/patterns/confirm-provider";
import { adminToast } from "@/components/admin/patterns/feedback";
import { useServerList } from "@/components/admin/patterns/server-list";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { editorialRequest, recordTitle, type EditorialRow } from "@/lib/admin/editorial";
import { RecordEditor } from "./record-editor";

export type ResourcesPageProps = {
  en: boolean;
  queue?: boolean;
  title: string;
  description: string;
  resources: { value: string; label: string }[];
  canCreate: boolean;
};

type QueueFilter = "all" | "reviews" | "revisions";

/**
 * List surface for the editorial resources.
 *
 * Rows come from the real paginated endpoint, the language switch picks the
 * Persian or English title, and opening a row loads the real form data. The
 * filter values are the ones the backend already implements (`queue=reviews`,
 * `queue=revisions`, `queue=all`). Changing the resource or the queue resets
 * the page by remounting the inner list instead of syncing state in an effect.
 */
export function RecordsPage({ en, queue = false, title, description, resources, canCreate }: ResourcesPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedResource = searchParams.get("resource");
  const requestedFilter = searchParams.get("filter");
  const resource = resources.some((item) => item.value === requestedResource) ? (requestedResource as string) : resources[0]?.value ?? "opportunities";
  const filter: QueueFilter = requestedFilter === "all" || requestedFilter === "reviews" || requestedFilter === "revisions" ? (requestedFilter as QueueFilter) : "all";
  const selection = { resource, filter };

  function handleSelect(next: { resource: string; filter: QueueFilter }) {
    const params = new URLSearchParams(window.location.search);
    params.set("resource", next.resource);
    params.set("filter", next.filter);
    router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <RecordsList
      key={`${selection.resource}:${selection.filter}`}
      en={en}
      queue={queue}
      title={title}
      description={description}
      resources={resources}
      canCreate={canCreate}
      selection={selection}
      onSelect={handleSelect}
    />
  );
}

function RecordsList({
  en,
  queue,
  title,
  description,
  resources,
  canCreate,
  selection,
  onSelect,
}: ResourcesPageProps & {
  selection: { resource: string; filter: QueueFilter };
  onSelect: (next: { resource: string; filter: QueueFilter }) => void;
}) {
  const { caps } = useAdminAccess();
  const confirm = useAdminConfirm();
  const { resource, filter } = selection;
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [open, setOpen] = useState<false | { row: EditorialRow | null }>(false);
  const [deleting, setDeleting] = useState<string | number | null>(null);

  const text = useCallback((fa: string, english: string) => (en ? english : fa), [en]);
  const activeResource = resources.find((item) => item.value === resource) ?? resources[0];

  const list = useServerList<EditorialRow>({
    endpoint: `/editorial/${resource}/`,
    params: queue ? { queue: filter } : undefined,
    page,
    pageSize,
    refreshKey: refresh,
  });

  const rows = list.data?.results ?? [];
  const visible = search.trim()
    ? rows.filter((row) => recordTitle(row).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    : rows;

  async function removeDraft(row: EditorialRow) {
    const accepted = await confirm({
      title: text("حذف پیش‌نویس", "Delete draft"),
      description: `${recordTitle(row)} — ${text("این عمل بازگشت‌پذیر نیست.", "This cannot be undone.")}`,
      confirmLabel: text("حذف", "Delete"),
      cancelLabel: text("انصراف", "Cancel"),
      destructive: true,
    });
    if (!accepted) return;
    setDeleting(row.id);
    try {
      await editorialRequest(`${resource}/${row.id}/draft/`, { method: "DELETE", version: row.version, en });
      adminToast.success(text("پیش‌نویس حذف شد", "Draft deleted"), recordTitle(row));
      setRefresh((value) => value + 1);
    } catch (error) {
      adminToast.error(
        text("حذف انجام نشد", "Could not delete"),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setDeleting(null);
    }
  }

  const toolbar = (
    <>
      {resources.length > 1 ? (
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-accent p-1"
          role="group"
          aria-label={text("نوع محتوا", "Content type")}
        >
          {resources.map((item) => (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={item.value === resource ? "primary" : "ghost"}
              aria-pressed={item.value === resource}
              onClick={() => onSelect({ resource: item.value, filter })}
            >
              {item.label}
            </Button>
          ))}
        </div>
      ) : null}
      {queue ? (
        <div
          className="flex flex-wrap items-center gap-1 rounded-lg bg-accent p-1"
          role="group"
          aria-label={text("صف", "Queue")}
        >
          {(
            [
              ["all", text("همه", "All")],
              ["reviews", text("پیش‌نویس‌ها", "Drafts")],
              ["revisions", text("نسخه‌ها", "Revisions")],
            ] as [QueueFilter, string][]
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={filter === value ? "primary" : "ghost"}
              aria-pressed={filter === value}
              onClick={() => onSelect({ resource, filter: value })}
            >
              {label}
            </Button>
          ))}
        </div>
      ) : null}
      {canCreate ? (
        <Button size="sm" onClick={() => setOpen({ row: null })}>
          <Plus aria-hidden />
          {text("افزودن", "Add")}
        </Button>
      ) : null}
    </>
  );

  return (
    <AdminListShell title={activeResource?.label} description={description} toolbar={toolbar}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="w-full max-w-xs">
          <AdminSearchInput
            value={search}
            onChange={setSearch}
            ariaLabel={text("جست‌وجو در این صفحه", "Search this page")}
            placeholder={text("جست‌وجو در این صفحه…", "Search this page…")}
            disabled={list.state !== "ready"}
          />
        </div>
        <p className="text-2xs text-muted-foreground">
          {text("جست‌وجوی سریع فقط روی ردیف‌های همین صفحه اثر دارد.", "Quick search only filters the rows on this page.")}
        </p>
      </div>

      {list.state === "denied" ? (
        <ErrorState en={en} denied />
      ) : list.state === "error" || list.state === "expired" ? (
        <ErrorState en={en} onRetry={list.retry} />
      ) : (
        <AdminTableFrame>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[16rem]">{text("عنوان", "Title")}</TableHead>
              <TableHead className="hidden md:table-cell">{text("وضعیت انتشار", "Publication")}</TableHead>
              <TableHead className="hidden lg:table-cell">{text("وضعیت بررسی", "Review")}</TableHead>
              <TableHead className="hidden xl:table-cell">{text("آخرین به‌روزرسانی", "Updated")}</TableHead>
              <TableHead className="w-[1%] whitespace-nowrap text-end">{text("عملیات", "Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.state === "loading" || list.state === "idle" ? (
              <AdminTableSkeleton rows={6} columns={5} />
            ) : !visible.length ? (
              <AdminTableEmpty colSpan={5}>
                {search
                  ? text("در این صفحه ردیفی با جست‌وجوی شما پیدا نشد.", "No row on this page matches your search.")
                  : queue
                    ? text("در این صف رکوردی نیست.", "This queue is empty.")
                    : text("رکوردی برای نمایش نیست.", "There are no records to show.")}
              </AdminTableEmpty>
            ) : (
              visible.map((row) => {
                const updated = row.updated_at ?? row.created_at;
                return (
                  <TableRow key={String(row.id)}>
                    <TableCell>
                      <button
                        type="button"
                        className="cursor-pointer text-start text-xs font-medium text-foreground underline-offset-2 hover:underline"
                        onClick={() => setOpen({ row })}
                      >
                        <bdi dir="auto">{recordTitle(row)}</bdi>
                      </button>
                      <span className="mt-0.5 block truncate text-2xs text-muted-foreground" dir="ltr">
                        {String(row.id)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <StatusBadge value={row.publication_status ? String(row.publication_status) : undefined} en={en} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <StatusBadge value={row.review_status ? String(row.review_status) : undefined} en={en} />
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-2xs text-muted-foreground xl:table-cell">
                      {adminDate(updated ? String(updated) : undefined, en)}
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setOpen({ row })}>
                          {text("بررسی", "Open")}
                        </Button>
                        {caps.canDeleteDraft && row.publication_status === "draft" ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={deleting === row.id}
                            onClick={() => void removeDraft(row)}
                          >
                            {text("حذف", "Delete")}
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </AdminTableFrame>
      )}

      {list.state === "ready" ? (
        <AdminPagination
          page={page}
          totalPages={list.totalPages}
          count={list.data?.count}
          en={en}
          onPageChange={setPage}
        />
      ) : null}

      <Sheet open={open !== false} onOpenChange={(next) => (!next ? setOpen(false) : undefined)}>
        <SheetContent side={en ? "right" : "left"} className="w-full sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
            {open !== false ? (
              <RecordEditor
                key={`${resource}:${open.row ? open.row.id : "new"}`}
                resource={resource}
                resourceLabel={activeResource?.label ?? resource}
                row={open.row}
                caps={caps}
                en={en}
                onClose={() => setOpen(false)}
                onSaved={() => setRefresh((value) => value + 1)}
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <p className="text-2xs text-muted-foreground">
        {list.data
          ? en
            ? `${adminNumber(list.data.count, true)} records in total`
            : `${adminNumber(list.data.count, false)} رکورد در مجموع`
          : null}
      </p>
    </AdminListShell>
  );
}
