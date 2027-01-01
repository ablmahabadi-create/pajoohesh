"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/admin/metronic/ui/alert-dialog";
import { cn } from "@/lib/admin/utils";

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
};

type ConfirmRequest = ConfirmOptions & { resolve: (value: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

/**
 * Promise-based confirmation built on the Metronic AlertDialog.
 *
 * Pages call `await confirm({...})` and decide what to do with the answer. The
 * dialog always resolves exactly once, is keyboard operable, returns focus to
 * the previous element, and replaces `window.confirm()` without changing any
 * request the server receives.
 */
export function AdminConfirmProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const settled = useRef(false);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      settled.current = false;
      const finish = (value: boolean) => {
        if (settled.current) return;
        settled.current = true;
        resolve(value);
        setRequest(null);
      };
      setRequest({ ...options, resolve: finish });
    });
  }, []);

  // A pending dialog must not survive unmount without answering its promise.
  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) request?.resolve(false);
  }, [request]);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <AlertDialog open={request !== null} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{request?.title}</AlertDialogTitle>
            {request?.description ? (
              <AlertDialogDescription className="whitespace-pre-line leading-relaxed">
                {request.description}
              </AlertDialogDescription>
            ) : null}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => request?.resolve(false)}>
              {request?.cancelLabel}
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(request?.destructive && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
              onClick={() => request?.resolve(true)}
            >
              {request?.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}

export function useAdminConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useAdminConfirm must be used inside AdminConfirmProvider");
  return confirm;
}
