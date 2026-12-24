"use client";

import { useMemo, useState } from "react";
import {
  BellOff,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type {
  PlannerTask,
  Reminder,
  ReminderType,
  SavedOpportunity,
  TaskPriority,
  TaskStatus,
} from "@/lib/workspace-types";
import {
  REMINDER_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "@/lib/workspace-types";
import { tehranDayKey, useWorkspaceData, WS_PAGE_MAX } from "@/lib/workspace-client";
import { formatDateDual } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import {
  REMINDER_TYPE_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  choiceLabel,
} from "./labels";
import {
  ConfirmDialog,
  FormDialog,
  FormFeedback,
  WsBadge,
  WsSelect,
  WsState,
  WsToolbar,
  useDebounced,
} from "./ui";

/**
 * R07 — planner: real tasks (/me/tasks/) and reminders (/me/reminders/) with
 * full CRUD, status workflow, priority/status filters, "today" focus and
 * delete confirmations. Every mutation hits the real API.
 */

type PlannerData = {
  tasks: PlannerTask[];
  reminders: Reminder[];
  savedTitles: Map<string, string>;
};

async function loadPlanner(signal: AbortSignal): Promise<PlannerData> {
  const [tasks, reminders] = await Promise.all([
    api.me.tasks.list({ page_size: WS_PAGE_MAX }),
    api.me.reminders.list({ page_size: WS_PAGE_MAX }),
  ]);
  const savedTitles = new Map<string, string>();
  try {
    const saved = await api.me.savedOpportunities.list({ page_size: WS_PAGE_MAX });
    saved.results.forEach((item) =>
      savedTitles.set(item.opportunity, item.opportunity_title || item.opportunity),
    );
  } catch {
    // Opportunity link labels stay raw IDs; the planner still works.
  }
  return { tasks: tasks.results, reminders: reminders.results, savedTitles };
}

export function PlannerContent({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const { state, refresh } = useWorkspaceData(loadPlanner, []);
  const [tab, setTab] = useState<"tasks" | "reminders">("tasks");

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");

  const [taskEditor, setTaskEditor] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    priority: "normal" as TaskPriority,
    status: "pending" as TaskStatus,
    due_date: "",
    opportunity: "",
  });
  const [deleteTarget, setDeleteTarget] = useState<PlannerTask | Reminder | null>(null);
  const [deleteKind, setDeleteKind] = useState<"task" | "reminder">("task");

  const [reminderEditor, setReminderEditor] = useState(false);
  const [reminderForm, setReminderForm] = useState({
    remind_at: "",
    reminder_type: "one_day_before" as ReminderType,
    notes: "",
    opportunity: "",
  });

  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");

  const data = state.phase === "ready" ? state.data : null;
  const today = tehranDayKey(new Date());

  const visibleTasks = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();
    return data.tasks
      .filter((task) => {
        if (statusFilter !== "all" && task.status !== statusFilter) return false;
        if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
        if (query && !`${task.title}\n${task.description}`.toLowerCase().includes(query))
          return false;
        return true;
      })
      .sort((a, b) => {
        const dueA = a.due_date ? Date.parse(a.due_date) : Number.MAX_SAFE_INTEGER;
        const dueB = b.due_date ? Date.parse(b.due_date) : Number.MAX_SAFE_INTEGER;
        return dueA - dueB;
      });
  }, [data, debouncedSearch, statusFilter, priorityFilter]);

  const visibleReminders = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();
    return data.reminders
      .filter(
        (reminder) =>
          !query || (reminder.notes || "").toLowerCase().includes(query),
      )
      .sort((a, b) => Date.parse(a.remind_at) - Date.parse(b.remind_at));
  }, [data, debouncedSearch]);

  function openTaskEditor(task?: PlannerTask) {
    setEditingTask(task ?? null);
    setTaskForm({
      title: task?.title ?? "",
      description: task?.description ?? "",
      priority: task?.priority ?? "normal",
      status: task?.status ?? "pending",
      due_date: task?.due_date ? task.due_date.slice(0, 16) : "",
      opportunity: task?.opportunity ?? "",
    });
    setFormError("");
    setTaskEditor(true);
  }

  async function submitTask() {
    setBusy(true);
    setFormError("");
    const payload = {
      title: taskForm.title.trim(),
      description: taskForm.description,
      priority: taskForm.priority,
      status: taskForm.status,
      due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
      opportunity: taskForm.opportunity || null,
    };
    try {
      if (editingTask) {
        await api.me.tasks.update(editingTask.id, payload);
        setFeedback(t("وظیفه به‌روزرسانی شد.|Task updated."));
      } else {
        await api.me.tasks.create(payload);
        setFeedback(t("وظیفه ثبت شد.|Task created."));
      }
      setTaskEditor(false);
      refresh();
    } catch {
      setFormError(t("ذخیره وظیفه ممکن نشد.|Could not save the task."));
    } finally {
      setBusy(false);
    }
  }

  async function setTaskStatus(task: PlannerTask, status: TaskStatus) {
    setBusy(true);
    try {
      await api.me.tasks.update(task.id, { status });
      refresh();
    } catch {
      setFormError(t("تغییر وضعیت ممکن نشد.|Could not change the status."));
    } finally {
      setBusy(false);
    }
  }

  async function submitReminder() {
    setBusy(true);
    setFormError("");
    try {
      await api.me.reminders.create({
        remind_at: new Date(reminderForm.remind_at).toISOString(),
        reminder_type: reminderForm.reminder_type,
        is_manual: true,
        notes: reminderForm.notes,
        opportunity: reminderForm.opportunity || null,
      });
      setFeedback(t("یادآور ثبت شد.|Reminder created."));
      setReminderEditor(false);
      refresh();
    } catch {
      setFormError(t("ذخیره یادآور ممکن نشد.|Could not save the reminder."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleReminder(reminder: Reminder) {
    setBusy(true);
    try {
      await api.me.reminders.update(reminder.id, { is_active: !reminder.is_active });
      refresh();
    } catch {
      setFormError(t("تغییر یادآور ممکن نشد.|Could not update the reminder."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      if (deleteKind === "task") await api.me.tasks.remove(deleteTarget.id);
      else await api.me.reminders.remove(deleteTarget.id);
      setFeedback(
        deleteKind === "task"
          ? t("وظیفه حذف شد.|Task deleted.")
          : t("یادآور حذف شد.|Reminder deleted."),
      );
      setDeleteTarget(null);
      refresh();
    } catch {
      setFormError(t("حذف ممکن نشد.|Could not delete the item."));
    } finally {
      setBusy(false);
    }
  }

  const statusTone = (status: TaskStatus) =>
    status === "completed"
      ? "success"
      : status === "in_progress"
        ? "info"
        : status === "cancelled"
          ? "danger"
          : "neutral";

  return (
    <div className="ws-content">
      <div className="ws-quick">
        <button
          type="button"
          className={tab === "tasks" ? "primary sm" : "outline sm"}
          onClick={() => setTab("tasks")}
          aria-pressed={tab === "tasks"}
        >
          {t("وظایف", "Tasks")}
        </button>
        <button
          type="button"
          className={tab === "reminders" ? "primary sm" : "outline sm"}
          onClick={() => setTab("reminders")}
          aria-pressed={tab === "reminders"}
        >
          {t("یادآورها", "Reminders")}
        </button>
        {tab === "tasks" ? (
          <button type="button" className="primary sm" onClick={() => openTaskEditor()}>
            <Plus size={15} aria-hidden="true" />
            {t("وظیفه جدید", "New task")}
          </button>
        ) : (
          <button
            type="button"
            className="primary sm"
            onClick={() => {
              setReminderForm({
                remind_at: "",
                reminder_type: "one_day_before",
                notes: "",
                opportunity: "",
              });
              setFormError("");
              setReminderEditor(true);
            }}
          >
            <Plus size={15} aria-hidden="true" />
            {t("یادآور جدید", "New reminder")}
          </button>
        )}
      </div>

      <WsToolbar
        search={search}
        onSearch={setSearch}
        searchLabel={
          tab === "tasks"
            ? t("جست‌وجو در وظایف…", "Search tasks…")
            : t("جست‌وجو در یادآورها…", "Search reminders…")
        }
      >
        {tab === "tasks" && (
          <>
            <WsSelect
              label={t("وضعیت", "Status")}
              value={statusFilter}
              onChange={(value) => setStatusFilter(value as "all" | TaskStatus)}
              options={[
                { value: "all", label: t("همه وضعیت‌ها", "All statuses") },
                ...TASK_STATUSES.map((value) => ({
                  value,
                  label: choiceLabel(TASK_STATUS_LABELS, value, en),
                })),
              ]}
            />
            <WsSelect
              label={t("اولویت", "Priority")}
              value={priorityFilter}
              onChange={(value) => setPriorityFilter(value as "all" | TaskPriority)}
              options={[
                { value: "all", label: t("همه اولویت‌ها", "All priorities") },
                ...TASK_PRIORITIES.map((value) => ({
                  value,
                  label: choiceLabel(TASK_PRIORITY_LABELS, value, en),
                })),
              ]}
            />
          </>
        )}
      </WsToolbar>

      <FormFeedback error={formError} message={feedback} />

      <WsState
        en={en}
        state={state}
        onRetry={refresh}
        empty={(data) =>
          tab === "tasks" ? (
            visibleTasks.length === 0 ? (
              <div className="notice empty" role="status">
                <strong>
                  {data.tasks.length === 0
                    ? t("وظیفه‌ای ندارید|No tasks yet")
                    : t("وظیفه‌ای با این فیلترها نیست|No tasks match these filters")}
                </strong>
              </div>
            ) : (
              <ul className="ws-list">
                {visibleTasks.map((task) => {
                  const overdue =
                    task.due_date !== null &&
                    task.status !== "completed" &&
                    tehranDayKey(task.due_date) < today;
                  return (
                    <li className="ws-row" key={task.id}>
                      <div className="ws-row__main">
                        <p className="ws-row__title">
                          <Check
                            size={16}
                            aria-hidden="true"
                            style={{
                              visibility: task.status === "completed" ? "visible" : "hidden",
                            }}
                          />{" "}
                          {task.title}
                        </p>
                        <ul className="ws-row__meta">
                          <li>
                            <WsBadge tone={statusTone(task.status)}>
                              {choiceLabel(TASK_STATUS_LABELS, task.status, en)}
                            </WsBadge>
                          </li>
                          <li>{choiceLabel(TASK_PRIORITY_LABELS, task.priority, en)}</li>
                          {task.due_date && (
                            <li className={overdue ? "ws-expired" : undefined}>
                              {t("سررسید", "Due")}: {formatDateDual(task.due_date, lang)}
                              {overdue ? ` · ${t("گذشته", "overdue")}` : ""}
                            </li>
                          )}
                          {task.opportunity && (
                            <li>
                              <a href={`/${lang}/opportunities/${task.opportunity}`}>
                                {data.savedTitles.get(task.opportunity) ||
                                  t("فرصت مرتبط", "Linked opportunity")}
                              </a>
                            </li>
                          )}
                          {task.conference && (
                            <li>
                              <a href={`/${lang}/conferences/${task.conference}`}>
                                {t("همایش مرتبط", "Linked conference")}
                              </a>
                            </li>
                          )}
                        </ul>
                      </div>
                      <div className="ws-row__actions">
                        {task.status !== "completed" && task.status !== "cancelled" && (
                          <button
                            type="button"
                            className="outline sm"
                            disabled={busy}
                            onClick={() =>
                              setTaskStatus(
                                task,
                                task.status === "pending" ? "in_progress" : "completed",
                              )
                            }
                          >
                            {task.status === "pending"
                              ? t("شروع", "Start")
                              : t("انجام شد", "Complete")}
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-action"
                          aria-label={t("ویرایش وظیفه", "Edit task")}
                          onClick={() => openTaskEditor(task)}
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-action"
                          aria-label={t("حذف وظیفه", "Delete task")}
                          onClick={() => {
                            setDeleteTarget(task);
                            setDeleteKind("task");
                          }}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : visibleReminders.length === 0 ? (
            <div className="notice empty" role="status">
              <strong>
                {data.reminders.length === 0
                  ? t("یادآوری ندارید|No reminders yet")
                  : t("یادآوری با این شرایط نیست|No reminders match")}
              </strong>
            </div>
          ) : (
            <ul className="ws-list">
              {visibleReminders.map((reminder) => (
                <li className="ws-row" key={reminder.id}>
                  <div className="ws-row__main">
                    <p className="ws-row__title">
                      {reminder.notes || choiceLabel(REMINDER_TYPE_LABELS, reminder.reminder_type, en)}
                    </p>
                    <ul className="ws-row__meta">
                      <li>{t("زمان", "At")}: {formatDateDual(reminder.remind_at, lang)}</li>
                      <li>{choiceLabel(REMINDER_TYPE_LABELS, reminder.reminder_type, en)}</li>
                      <li>
                        {reminder.is_cancelled
                          ? t("لغوشده", "Cancelled")
                          : reminder.is_active
                            ? t("فعال", "Active")
                            : t("غیرفعال", "Inactive")}
                      </li>
                      {reminder.opportunity && (
                        <li>
                          <a href={`/${lang}/opportunities/${reminder.opportunity}`}>
                            {data.savedTitles.get(reminder.opportunity) ||
                              t("فرصت مرتبط", "Linked opportunity")}
                          </a>
                        </li>
                      )}
                      {reminder.conference && (
                        <li>
                          <a href={`/${lang}/conferences/${reminder.conference}`}>
                            {t("همایش مرتبط", "Linked conference")}
                          </a>
                        </li>
                      )}
                    </ul>
                  </div>
                  <div className="ws-row__actions">
                    <button
                      type="button"
                      className="outline sm"
                      disabled={busy}
                      onClick={() => toggleReminder(reminder)}
                    >
                      <BellOff size={14} aria-hidden="true" />
                      {reminder.is_active ? t("خاموش", "Disable") : t("روشن", "Enable")}
                    </button>
                    <button
                      type="button"
                      className="icon-action"
                      aria-label={t("حذف یادآور", "Delete reminder")}
                      onClick={() => {
                        setDeleteTarget(reminder);
                        setDeleteKind("reminder");
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      />

      <FormDialog
        open={taskEditor}
        title={editingTask ? t("ویرایش وظیفه", "Edit task") : t("وظیفه جدید", "New task")}
        onClose={() => {
          setTaskEditor(false);
          setFormError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitTask();
          }}
        >
          <label>
            <span>{t("عنوان", "Title")}</span>
            <input
              value={taskForm.title}
              onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
              required
              maxLength={300}
            />
          </label>
          <label>
            <span>{t("توضیح (اختیاری)", "Description (optional)")}</span>
            <textarea
              value={taskForm.description}
              onChange={(event) =>
                setTaskForm({ ...taskForm, description: event.target.value })
              }
            />
          </label>
          <div className="ws-form-grid">
            <label>
              <span>{t("اولویت", "Priority")}</span>
              <select
                value={taskForm.priority}
                onChange={(event) =>
                  setTaskForm({ ...taskForm, priority: event.target.value as TaskPriority })
                }
              >
                {TASK_PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {choiceLabel(TASK_PRIORITY_LABELS, value, en)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("وضعیت", "Status")}</span>
              <select
                value={taskForm.status}
                onChange={(event) =>
                  setTaskForm({ ...taskForm, status: event.target.value as TaskStatus })
                }
              >
                {TASK_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {choiceLabel(TASK_STATUS_LABELS, value, en)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span>{t("سررسید (اختیاری)", "Due date (optional)")}</span>
            <input
              type="datetime-local"
              value={taskForm.due_date}
              onChange={(event) => setTaskForm({ ...taskForm, due_date: event.target.value })}
            />
          </label>
          <label>
            <span>{t("پیوند به فرصت (اختیاری)", "Link to opportunity (optional)")}</span>
            <select
              value={taskForm.opportunity}
              onChange={(event) =>
                setTaskForm({ ...taskForm, opportunity: event.target.value })
              }
            >
              <option value="">{t("بدون پیوند", "No link")}</option>
              {[...(data?.savedTitles.entries() ?? [])].map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !taskForm.title.trim()}>
              {busy ? "…" : t("ذخیره", "Save")}
            </button>
            <button
              type="button"
              className="outline"
              onClick={() => {
                setTaskEditor(false);
                setFormError("");
              }}
            >
              <X size={15} aria-hidden="true" />
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>

      <FormDialog
        open={reminderEditor}
        title={t("یادآور جدید", "New reminder")}
        onClose={() => {
          setReminderEditor(false);
          setFormError("");
        }}
      >
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submitReminder();
          }}
        >
          <label>
            <span>{t("زمان یادآوری", "Remind at")}</span>
            <input
              type="datetime-local"
              value={reminderForm.remind_at}
              onChange={(event) =>
                setReminderForm({ ...reminderForm, remind_at: event.target.value })
              }
              required
            />
          </label>
          <label>
            <span>{t("نوع", "Type")}</span>
            <select
              value={reminderForm.reminder_type}
              onChange={(event) =>
                setReminderForm({
                  ...reminderForm,
                  reminder_type: event.target.value as ReminderType,
                })
              }
            >
              {REMINDER_TYPES.map((value) => (
                <option key={value} value={value}>
                  {choiceLabel(REMINDER_TYPE_LABELS, value, en)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("یادداشت یادآور", "Notes")}</span>
            <input
              value={reminderForm.notes}
              onChange={(event) =>
                setReminderForm({ ...reminderForm, notes: event.target.value })
              }
            />
          </label>
          <label>
            <span>{t("پیوند به فرصت (اختیاری)", "Link to opportunity (optional)")}</span>
            <select
              value={reminderForm.opportunity}
              onChange={(event) =>
                setReminderForm({ ...reminderForm, opportunity: event.target.value })
              }
            >
              <option value="">{t("بدون پیوند", "No link")}</option>
              {[...(data?.savedTitles.entries() ?? [])].map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <FormFeedback error={formError} />
          <div className="ws-dialog-actions">
            <button className="primary" type="submit" disabled={busy || !reminderForm.remind_at}>
              {busy ? "…" : t("ذخیره", "Save")}
            </button>
            <button type="button" className="outline" onClick={() => setReminderEditor(false)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={
          deleteKind === "task"
            ? t("حذف وظیفه؟", "Delete this task?")
            : t("حذف یادآور؟", "Delete this reminder?")
        }
        description={
          deleteTarget
            ? "title" in deleteTarget
              ? deleteTarget.title
              : deleteTarget.notes
            : undefined
        }
        confirmLabel={t("حذف", "Delete")}
        cancelLabel={t("انصراف", "Cancel")}
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
