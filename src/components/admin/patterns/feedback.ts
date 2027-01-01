"use client";

import { toast } from "sonner";

/**
 * Admin toast helpers built on the Metronic Sonner toaster.
 *
 * The toaster is mounted once in the admin shell, so pages only call these
 * helpers. Every message is supplied by the page with real server feedback;
 * nothing is announced unless an operation actually finished.
 */
export const adminToast = {
  success(title: string, description?: string) {
    toast.success(title, { description });
  },
  error(title: string, description?: string) {
    toast.error(title, { description, duration: 8000 });
  },
  info(title: string, description?: string) {
    toast.info(title, { description });
  },
  warning(title: string, description?: string) {
    toast.warning(title, { description, duration: 8000 });
  },
  loading(title: string) {
    return toast.loading(title);
  },
  dismiss(id?: string | number) {
    toast.dismiss(id);
  },
};
