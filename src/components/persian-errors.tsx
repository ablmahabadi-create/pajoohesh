// persian_errors_frontend.tsx
// Modern Persian error toast system for Next.js / React.
// All user-visible errors are rendered in Persian with RTL-friendly design.

"use client";

import React, {
  createContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import { AlertCircle, Clock, CheckCircle, Info, X } from "lucide-react";

/* ──────────────────────── types ──────────────────────── */

export type ErrorSeverity = "info" | "success" | "warning" | "error";

export type ErrorMessage = {
  id: string;
  severity: ErrorSeverity;
  title: string;
  message: string;
  timestamp: number;
  dismissible?: boolean;
};

export type ErrorContextValue = {
  showError: (
    message: string,
    severity?: ErrorSeverity,
    title?: string,
    dismissible?: boolean
  ) => void;
  showApiError: (error: unknown, fallbackTitle?: string) => void;
  hideError: (id: string) => void;
  errors: ErrorMessage[];
  clearErrors: () => void;
};

/* ──────────────────────── Persian messages ──────────────────────── */

// Pure Persian status-code messages (no English embedded).
const STATUS_MESSAGES: Record<number, { title: string; message: string }> = {
  0: {
    title: "اتصال برقرار نیست",
    message: "اتصال به سرور برقرار نیست. لطفاً اینترنت را بررسی کرده و دوباره تلاش کنید.",
  },
  400: {
    title: "درخواست نامعتبر",
    message: "درخواست شما نامعتبر است. لطفاً داده‌های ورودی را بررسی کنید.",
  },
  401: {
    title: "احراز هویت ناموفق",
    message: "نام کاربری یا رمز عبور اشتباه است. لطفاً دوباره وارد شوید.",
  },
  403: {
    title: "دسترسی غیرمجاز",
    message: "شما دسترسی لازم برای انجام این عملیات را ندارید.",
  },
  404: {
    title: "یافت نشد",
    message: "منبع درخواستی یافت نشد یا لینک معتبر نیست.",
  },
  409: {
    title: "نزاع به‌روزرسانی",
    message: "این رکورد توسط درخواست دیگری تغییر کرده است. لطفاً دوباره تلاش کنید.",
  },
  429: {
    title: "تعداد درخواست‌ها زیاد است",
    message: "لطفاً کمی صبر کرده و دوباره تلاش کنید.",
  },
  500: {
    title: "خطای سرور",
    message: "خطایی در سرور رخ داد. لطفاً بعداً دوباره تلاش کنید.",
  },
};

const DEFAULT_TITLE: Record<ErrorSeverity, string> = {
  error: "خطا",
  warning: "هشدار",
  info: "اطلاع",
  success: "موفقیت",
};

const SEVERITY_CONFIG: Record<ErrorSeverity, { icon: React.ElementType; bg: string; text: string; border: string }> = {
  error: {
    icon: AlertCircle,
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
  },
  warning: {
    icon: Clock,
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  info: {
    icon: Info,
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  success: {
    icon: CheckCircle,
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
  },
};

const errorIdGenerator = () => `err-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/* ──────────────────────── context ──────────────────────── */

const ErrorContext = createContext<ErrorContextValue>({
  showError: () => {},
  showApiError: () => {},
  hideError: () => {},
  errors: [],
  clearErrors: () => {},
});

/**
 * Maps an ApiError / unknown value to a Persian title + message.
 * Backend already returns Persian messages, so `error.message` is preferred.
 */
function toPersianError(error: unknown): { title: string; message: string } {
  const apiErr = error as { message?: string; status?: number; code?: string } | undefined;
  const message = apiErr?.message;
  if (typeof message === "string" && message.trim().length > 0) {
    return { title: DEFAULT_TITLE.error, message };
  }
  const status = apiErr?.status;
  if (typeof status === "number" && STATUS_MESSAGES[status]) {
    return STATUS_MESSAGES[status];
  }
  return STATUS_MESSAGES[0];
}

/* ──────────────────────── provider ──────────────────────── */

export function PersianErrorToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [errors, setErrors] = useState<ErrorMessage[]>([]);

  const hideError = useCallback((id: string) => {
    setErrors((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const showError = useCallback(
    (
      message: string,
      severity: ErrorSeverity = "error",
      title?: string,
      dismissible = true
    ) => {
      const id = errorIdGenerator();
      const entry: ErrorMessage = {
        id,
        severity,
        title: title || DEFAULT_TITLE[severity],
        message,
        timestamp: Date.now(),
        dismissible,
      };
      setErrors((prev) => [...prev, entry]);
      if (dismissible && severity !== "error") {
        setTimeout(() => hideError(id), 5000);
      }
      return id;
    },
    [hideError]
  );

  const showApiError = useCallback(
    (error: unknown, fallbackTitle?: string) => {
      const { title, message } = toPersianError(error);
      showError(message, "error", fallbackTitle || title, true);
    },
    [showError]
  );

  const value: ErrorContextValue = {
    showError,
    showApiError,
    hideError,
    errors,
    clearErrors,
  };

  return (
    <ErrorContext.Provider value={value}>
      {children}
      <PersianErrorToast errors={errors} hideError={hideError} />
    </ErrorContext.Provider>
  );
}

/* ──────────────────────── toast list ──────────────────────── */

export function PersianErrorToast({
  errors,
  hideError,
}: {
  errors: ErrorMessage[];
  hideError: (id: string) => void;
}) {
  if (errors.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none">
      {errors.slice().reverse().map((err) => {
        const cfg = SEVERITY_CONFIG[err.severity];
        const Icon = cfg.icon;
        return (
          <div
            key={err.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border shadow-lg bg-white p-3 animate-in fade-in slide-in-from-top-2 duration-300"
            dir="rtl"
          >
            <div className={`${cfg.bg} ${cfg.border}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0 leading-relaxed">
              <h3 className={`text-sm font-semibold ${cfg.text}`}>{err.title}</h3>
              <p className="text-xs text-gray-600 mt-0.5">{err.message}</p>
            </div>
            <button
              onClick={() => hideError(err.id)}
              aria-label="بستن خطا"
              className="ml-2 flex-shrink-0 rounded p-1.5 hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ──────────────────────── hooks ──────────────────────── */

/** Hook for using Persian error toasts. */
export function usePersianErrors(): ErrorContextValue {
  const context = React.useContext(ErrorContext);
  if (!context) {
    throw new Error("usePersianErrors must be used within a PersianErrorToastProvider");
  }
  return context;
}

/** Convenience hook: show an ApiError / unknown error as a Persian toast. */
export function useApiError() {
  const { showApiError } = usePersianErrors();
  return (error: unknown, fallbackTitle?: string) => {
    showApiError(error, fallbackTitle);
  };
}

/** Mount-once component that shows a Persian error toast. */
export function PersianError({
  message,
  severity = "error",
  title,
  dismissible = true,
}: {
  message: string;
  severity?: ErrorSeverity;
  title?: string;
  dismissible?: boolean;
}) {
  const { showError } = usePersianErrors();
  useEffect(() => {
    showError(message, severity, title, dismissible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}