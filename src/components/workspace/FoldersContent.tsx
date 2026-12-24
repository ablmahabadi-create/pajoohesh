"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Folder as FolderIcon,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { api, localizeTitle } from "@/lib/api";
import type { Folder, FolderItem, SavedOpportunity } from "@/lib/workspace-types";
import {
  fetchOpportunityDetails,
  useWorkspaceData,
  WS_PAGE_MAX,
} from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import type { OpportunityDetail } from "@/lib/api";
import {
  ConfirmDialog,
  FormDialog,
  FormFeedback,
  WsSelect,
  WsState,
  WsToolbar,
  useDebounced,
} from "./ui";

/**
 * R07 — folders. Real CRUD on /me/folders/ plus /me/folder-items/: create,
 * rename (name/description), delete with confirmation, search, and per-folder
 * item management (add from saved, move between folders, remove).
 */

type FolderItemDetail = FolderItem & {
  detail?: OpportunityDetail;
  title: string;
};

type FoldersData = {
  folders: Folder[];
  items: FolderItem[];
  details: Map<string, OpportunityDetail>;
  detailsFailed: boolean;
};

async function loadFolders(signal: AbortSignal): Promise<FoldersData> {
  const [folderList, itemList] = await Promise.all([
    api.me.folders.list({ page_size: WS_PAGE_MAX }),
    api.me.folderItems.list({ page_size: WS_PAGE_MAX }),
  ]);
  let details = new Map<string, OpportunityDetail>();
  let detailsFailed = false;
  const opportunityIds = itemList.results
    .map((item) => item.opportunity)
    .filter((value): value is string => Boolean(value));
  if (opportunityIds.length > 0) {
    try {
      details = await fetchOpportunityDetails(opportunityIds, signal);
    } catch (error) {
      if ((error as { name?: string }).name === "AbortError") throw error;
      detailsFailed = true;
    }
  }
  return {
    folders: folderList.results,
    items: itemList.results,
    details,
    detailsFailed,
  };
}

export function FoldersContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadFolders, []);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [feedback, setFeedback] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  // create / edit / delete dialog state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Folder | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Folder | null>(null);

  // add / move item dialogs
  const [addItemFor, setAddItemFor] = useState<Folder | null>(null);
  const [savedForPicker, setSavedForPicker] = useState<SavedOpportunity[]>([]);
  const [moveItem, setMoveItem] = useState<FolderItemDetail | null>(null);
  const [moveTarget, setMoveTarget] = useState("");

  useEffect(() => {
    if (!addItemFor || savedForPicker.length > 0) return;
    api.me.savedOpportunities
      .list({ page_size: WS_PAGE_MAX })
      .then((list) => setSavedForPicker(list.results))
      .catch(() => setSavedForPicker([]));
  }, [addItemFor, savedForPicker.length]);

  const data = state.phase === "ready" ? state.data : null;

  const visibleFolders = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();
    return data.folders.filter(
      (folder) =>
        !query ||
        folder.name.toLowerCase().includes(query) ||
        folder.description.toLowerCase().includes(query),
    );
  }, [data, debouncedSearch]);

  const folderItems = useMemo(() => {
    if (!data) return [];
    return data.items
      .filter((item) => !selectedFolder || item.folder === selectedFolder)
      .map((item) => {
        const detail = item.opportunity ? data.details.get(item.opportunity) : undefined;
        return {
          ...item,
          detail,
          title: detail
            ? localizeTitle(detail, lang)
            : item.opportunity ??
              (item.conference
                ? t("همایش ذخیره‌شده", "Saved conference")
                : t("بدون عنوان", "Untitled")),
        };
      });
  }, [data, selectedFolder, lang]);

  function resetForm() {
    setEditing(null);
    setName("");
    setDescription("");
    setFormError("");
  }

  async function submitFolder() {
    setBusy(true);
    setFormError("");
    try {
      if (editing) {
        await api.me.folders.update(editing.id, { name, description });
        setFeedback(t("پوشه به‌روزرسانی شد.|Folder updated."));
      } else {
        await api.me.folders.create({ name, description });
        setFeedback(t("پوشه ساخته شد.|Folder created."));
      }
      setEditorOpen(false);
      resetForm();
      refresh();
    } catch (error) {
      const status = (error as { status?: number }).status;
      setFormError(
        status === 400
          ? t("نام پوشه تکراری یا نامعتبر است.|The folder name is duplicate or invalid.")
          : t("ذخیره پوشه ممکن نشد.|Could not save the folder."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function deleteFolder() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.me.folders.remove(deleteTarget.id);
      if (selectedFolder === deleteTarget.id) setSelectedFolder("");
      setFeedback(t("پوشه حذف شد.|Folder deleted."));
      setDeleteTarget(null);
      refresh();
    } catch {
      setFormError(t("حذف پوشه ممکن نشد.|Could not delete the folder."));
    } finally {
      setBusy(false);
    }
  }

  async function addItem(folderId: string, opportunity: string) {
    setBusy(true);
    setFormError("");
    try {
      await api.me.folderItems.create({ folder: folderId, opportunity });
      setFeedback(t("فرصت به پوشه افزوده شد.|Opportunity added to the folder."));
      setAddItemFor(null);
      refresh();
    } catch (error) {
      const status = (error as { status?: number }).status;
      setFormError(
        status === 400
          ? t("این فرصت قبلاً در این پوشه هست.|This opportunity is already in that folder.")
          : t("افزودن به پوشه ممکن نشد.|Could not add to the folder."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitMove() {
    if (!moveItem || !moveTarget) return;
    setBusy(true);
    setFormError("");
    try {
      await api.me.folderItems.update(moveItem.id, { folder: moveTarget });
      setFeedback(t("آیتم منتقل شد.|Item moved."));
      setMoveItem(null);
      refresh();
    } catch {
      setFormError(t("انتقال ممکن نشد.|Could not move the item."));
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item: FolderItemDetail) {
    setBusy(true);
    setFormError("");
    try {
      await api.me.folderItems.remove(item.id);
      setFeedback(t("آیتم از پوشه حذف شد.|Item removed from the folder."));
      refresh();
    } catch {
      setFormError(t("حذف آیتم ممکن نشد.|Could not remove the item."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button
          type="button"
          className="primary sm"
          onClick={() => {
            resetForm();
            setEditorOpen(true);
          }}
        >
          <FolderPlus size={15} aria-hidden="true" />
          {t("پوشه جدید", "New folder")}
        </button>
      </div>

      <WsToolbar
        search={search}
        onSearch={setSearch}
        searchLabel={t("جست‌وجو در پوشه‌ها…", "Search folders…")}
      >
        <WsSelect
          label={t("پوشه", "Folder")}
          value={selectedFolder}
          onChange={setSelectedFolder}
          options={[
            { value: "", label: t("همه پوشه‌ها", "All folders") },
            ...visibleFolders.map((folder) => ({ value: folder.id, label: folder.name })),
          ]}
        />
      </WsToolbar>

      <FormFeedback error={formError} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) => (
          <>
            {data.folders.length === 0 ? (
              <div className="notice empty" role="status">
                <strong>{t("پوشه‌ای ندارید|No folders yet")}</strong>
                <p>
                  {t(
                    "پوشه‌ها دسته‌بندی شخصی فرصت‌های ذخیره‌شده شما هستند.",
                    "Folders group your saved opportunities however you like.",
                  )}
                </p>
              </div>
            ) : (
              <>
                <ul className="ws-list">
                  {visibleFolders.map((folder) => (
                    <li className="ws-row" key={folder.id}>
                      <div className="ws-row__main">
                        <p className="ws-row__title">
                          <FolderIcon size={16} aria-hidden="true" /> {folder.name}
                        </p>
                        {folder.description && (
                          <ul className="ws-row__meta">
                            <li>{folder.description}</li>
                          </ul>
                        )}
                        <ul className="ws-row__meta">
                          <li>
                            {folder.item_count.toLocaleString(en ? "en" : "fa-IR")}{" "}
                            {t("آیتم", "items")}
                          </li>
                          <li>{formatDateDual(folder.created_at, lang)}</li>
                        </ul>
                      </div>
                      <div className="ws-row__actions">
                        <button
                          type="button"
                          className="outline sm"
                          onClick={() => {
                            setSelectedFolder(folder.id);
                          }}
                        >
                          {t("مشاهده آیتم‌ها", "View items")}
                        </button>
                        <button
                          type="button"
                          className="outline sm"
                          onClick={() => setAddItemFor(folder)}
                        >
                          <Plus size={15} aria-hidden="true" />
                          {t("افزودن فرصت", "Add opportunity")}
                        </button>
                        <button
                          type="button"
                          className="icon-action"
                          aria-label={t("ویرایش پوشه", "Edit folder")}
                          onClick={() => {
                            setEditing(folder);
                            setName(folder.name);
                            setDescription(folder.description);
                            setEditorOpen(true);
                          }}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-action"
                          aria-label={t("حذف پوشه", "Delete folder")}
                          onClick={() => setDeleteTarget(folder)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <h2 className="ws-section-title">
                  <span>
                    {selectedFolder
                      ? t("آیتم‌های پوشه انتخاب‌شده", "Items in the selected folder")
                      : t("همه آیتم‌های پوشه‌ها", "All folder items")}
                  </span>
                </h2>
                {folderItems.length === 0 ? (
                  <p className="muted" role="status">
                    {t("آیتمی در این پوشه‌ها نیست.|No items in these folders yet.")}
                  </p>
                ) : (
                  <ul className="ws-list">
                    {folderItems.map((item) => (
                      <li className="ws-row" key={item.id}>
                        <div className="ws-row__main">
                          <p className="ws-row__title">
                            <a
                              href={
                                item.opportunity
                                  ? `/${lang}/opportunities/${item.opportunity}`
                                  : `/${lang}/conferences/${item.conference}`
                              }
                            >
                              <bdi>{item.title}</bdi>
                            </a>
                          </p>
                          <ul className="ws-row__meta">
                            <li>
                              {t("پوشه", "Folder")}{" "}
                              {data.folders.find((folder) => folder.id === item.folder)?.name ??
                                "—"}
                            </li>
                            <li>{formatDateDual(item.created_at, lang)}</li>
                          </ul>
                        </div>
                        <div className="ws-row__actions">
                          <button
                            type="button"
                            className="outline sm"
                            onClick={() => {
                              setMoveItem(item);
                              setMoveTarget(item.folder);
                            }}
                          >
                            <ArrowLeftRight size={14} aria-hidden="true" />
                            {t("انتقال", "Move")}
                          </button>
                          <button
                            type="button"
                            className="icon-action"
                            aria-label={t("حذف از پوشه", "Remove from folder")}
                            onClick={() => removeItem(item)}
                            disabled={busy}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </>
        )}
      />

      <FormDialog
        open={editorOpen}
        title={editing ? t("ویرایش پوشه", "Edit folder") : t("پوشه جدید", "New folder")}
        onClose={() => {
          setEditorOpen(false);
          resetForm();
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitFolder();
          }}
        >
          <label>
            <span>{t("نام پوشه", "Folder name")}</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={200}
            />
          </label>
          <label>
            <span>{t("توضیح (اختیاری)", "Description (optional)")}</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !name.trim()}>
              {busy ? "…" : t("ذخیره", "Save")}
            </button>
            <button
              type="button"
              className="outline"
              onClick={() => {
                setEditorOpen(false);
                resetForm();
              }}
            >
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>

      <FormDialog
        open={addItemFor !== null}
        title={t("افزودن فرصت به پوشه", "Add an opportunity to the folder")}
        onClose={() => {
          setAddItemFor(null);
          setFormError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            const select = (event.currentTarget.elements.namedItem("opportunity") as HTMLSelectElement);
            if (addItemFor && select.value) void addItem(addItemFor.id, select.value);
          }}
        >
          <label>
            <span>{t("از ذخیره‌های شما", "From your saved opportunities")}</span>
            <select name="opportunity" required>
              {savedForPicker.length === 0 && (
                <option value="">{t("فرصت ذخیره‌شده‌ای نیست", "No saved opportunities")}</option>
              )}
              {savedForPicker.map((saved) => (
                <option key={saved.id} value={saved.opportunity}>
                  {saved.opportunity_title || saved.opportunity}
                </option>
              ))}
            </select>
          </label>
          {savedForPicker.length === 0 && (
            <p className="muted">
              {t("ابتدا از صفحه فرصت‌ها فرصتی ذخیره کنید.", "Save an opportunity first.")}
            </p>
          )}
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || savedForPicker.length === 0}>
              {busy ? "…" : t("افزودن", "Add")}
            </button>
            <button type="button" className="outline" onClick={() => setAddItemFor(null)}>
              <X size={15} aria-hidden="true" />
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>

      <FormDialog
        open={moveItem !== null}
        title={t("انتقال به پوشه دیگر", "Move to another folder")}
        onClose={() => {
          setMoveItem(null);
          setFormError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitMove();
          }}
        >
          <p className="ws-dialog-desc">
            <bdi>{moveItem?.title}</bdi>
          </p>
          <label>
            <span>{t("پوشه مقصد", "Target folder")}</span>
            <select
              value={moveTarget}
              onChange={(event) => setMoveTarget(event.target.value)}
              required
            >
              {(data?.folders ?? [])
                .filter((folder) => folder.id !== moveItem?.folder)
                .map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
            </select>
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !moveTarget}>
              {busy ? "…" : t("انتقال", "Move")}
            </button>
            <button type="button" className="outline" onClick={() => setMoveItem(null)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={t("حذف پوشه؟", "Delete folder?")}
        description={
          deleteTarget
            ? t(
                `پوشه «${deleteTarget.name}» و عضویت آیتم‌هایش حذف می‌شود؛ خود فرصت‌ها ذخیره می‌مانند.`,
                `The folder “${deleteTarget.name}” and its memberships are deleted; the opportunities themselves stay saved.`,
              )
            : undefined
        }
        confirmLabel={t("حذف پوشه", "Delete folder")}
        cancelLabel={t("انصراف", "Cancel")}
        danger
        busy={busy}
        onConfirm={deleteFolder}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
