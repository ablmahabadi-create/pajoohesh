"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, X } from "lucide-react";
import type { AsyncState } from "@/lib/workspace-client";

/**
 * R07 shared workspace primitives: honest state notices, skeleton, accessible
 * dialogs and the small toolbar pieces reused by every /me/* section.
 * Styling relies on the design tokens in globals.css plus workspace.css.
 */

export function WsSkeleton({ en, rows = 4 }: { en: boolean; rows?: number }) {
  const widths = ["92%", "76%", "84%", "64%", "71%", "58%"].slice(0, rows);
  return (
    <div className="ws-skeleton" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{en ? "Loading…" : "در حال بارگذاری…"}</span>
      {widths.map((width, index) => (
        <span
          key={index}
          className="ws-skeleton-line"
          style={{ width }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

/** Service-unreachable / API error with an explicit retry action. */
export function WsError({
  en,
  message,
  unreachable,
  onRetry,
}: {
  en: boolean;
  message?: string;
  unreachable?: boolean;
  onRetry?: () => void;
}) {
  const title = unreachable
    ? en
      ? "The service is unreachable"
      : "سرویس در دسترس نیست"
    : en
      ? "Something went wrong"
      : "خطایی رخ داد";
  const body =
    message ??
    (unreachable
      ? en
        ? "Could not reach the PajouhNama API. Check your connection."
        : "ارتباط با API پژوه‌نما برقرار نشد؛ اتصال خود را بررسی کنید."
      : en
        ? "The request could not be completed."
        : "درخواست انجام نشد.");
  return (
    <div className="notice notice--error" role="alert">
      <strong className="notice-title">
        <AlertTriangle size={17} aria-hidden="true" />
        {title}
      </strong>
      <p>{body}</p>
      {onRetry && (
        <div className="actions">
          <button type="button" className="outline sm" onClick={onRetry}>
            <RefreshCw size={15} aria-hidden="true" />
            {en ? "Retry" : "تلاش دوباره"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Honest empty state with one clear next action. */
export function WsEmpty({
  en,
  title,
  description,
  action,
}: {
  en: boolean;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="notice empty ws-empty" role="status">
      <strong>
        <CheckCircle2 size={17} aria-hidden="true" />
        {title}
      </strong>
      {description && <p>{description}</p>}
      {action && <div className="actions">{action}</div>}
    </div>
  );
}

/** Renders the matching state block for an AsyncState result. */
export function WsState<T>({
  en,
  state,
  onRetry,
  empty,
}: {
  en: boolean;
  state: AsyncState<T>;
  onRetry?: () => void;
  empty: (data: T) => ReactNode;
}) {
  if (state.phase === "loading") return <WsSkeleton en={en} />;
  if (state.phase === "error-unreachable")
    return <WsError en={en} unreachable onRetry={onRetry} />;
  if (state.phase === "error")
    return <WsError en={en} message={state.message} onRetry={onRetry} />;
  return <>{empty(state.data)}</>;
}

function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const focusable = ref.current?.querySelector<HTMLElement>(
      "input, select, textarea, button, [href]",
    );
    focusable?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open, onClose]);
  return ref;
}

function Overlay({
  children,
  onClose,
  labelledBy,
  refEl,
}: {
  children: ReactNode;
  onClose: () => void;
  labelledBy: string;
  refEl: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      className="ws-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="ws-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        ref={refEl}
      >
        {children}
      </div>
    </div>
  );
}

/** Accessible confirmation dialog (delete flows and similar destructive acts). */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useDialog(open, onCancel);
  if (!open) return null;
  return (
    <Overlay onClose={onCancel} labelledBy="ws-confirm-title" refEl={ref}>
      <h2 id="ws-confirm-title" className="ws-dialog-title">
        {danger && <AlertTriangle size={18} aria-hidden="true" />}
        {title}
      </h2>
      {description && <p className="ws-dialog-desc">{description}</p>}
      <div className="ws-dialog-actions">
        <button
          type="button"
          className={danger ? "danger" : "primary"}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "…" : confirmLabel}
        </button>
        <button type="button" className="outline" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
      </div>
    </Overlay>
  );
}

/** Modal wrapper for create/edit forms. Body is the page's own form node. */
export function FormDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  return (
    <Overlay onClose={onClose} labelledBy="ws-form-title" refEl={ref}>
      <div className="ws-dialog-head">
        <h2 id="ws-form-title" className="ws-dialog-title">
          {title}
        </h2>
        <button
          type="button"
          className="icon-action"
          onClick={onClose}
          aria-label="بستن|Close"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      {children}
    </Overlay>
  );
}

/** Search + sort + filter toolbar row used by list sections. */
export function WsToolbar({
  search,
  onSearch,
  searchLabel,
  children,
}: {
  search: string;
  onSearch: (value: string) => void;
  searchLabel: string;
  children?: ReactNode;
}) {
  return (
    <div className="ws-toolbar" role="search">
      <label className="ws-search">
        <span className="sr-only">{searchLabel}</span>
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={searchLabel}
        />
      </label>
      {children}
    </div>
  );
}

export function WsSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="ws-field ws-select">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Prev/next pagination for paginated /me lists. */
export function WsPagination({
  en,
  page,
  pages,
  count,
  onPage,
}: {
  en: boolean;
  page: number;
  pages: number;
  count: number;
  onPage: (page: number) => void;
}) {
  if (pages <= 1) return null;
  const fmt = (value: number) => value.toLocaleString(en ? "en" : "fa-IR");
  return (
    <nav className="ws-pagination" aria-label={en ? "Pagination" : "صفحه‌بندی"}>
      <button
        type="button"
        className="outline sm"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
      >
        {en ? "Previous" : "قبلی"}
      </button>
      <span className="muted">
        {fmt(page)} / {fmt(pages)} · {fmt(count)} {en ? "items" : "مورد"}
      </span>
      <button
        type="button"
        className="outline sm"
        onClick={() => onPage(page + 1)}
        disabled={page >= pages}
      >
        {en ? "Next" : "بعدی"}
      </button>
    </nav>
  );
}

/** Inline error line for forms (API validation feedback). */
export function FormFeedback({
  error,
  message,
}: {
  error?: string;
  message?: string;
}) {
  if (error)
    return (
      <p className="form-error" role="alert">
        {error}
      </p>
    );
  if (message)
    return (
      <p className="form-success" role="status">
        {message}
      </p>
    );
  return null;
}

/** Small status pill with tone mapping reused across workspace tables. */
export function WsBadge({
  tone,
  children,
}: {
  tone: "neutral" | "success" | "warning" | "danger" | "info";
  children: ReactNode;
}) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

/** Debounced value for client-side search inputs. */
export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
