"use client";

import { cn } from "@/lib/admin/utils";
import { Toaster } from "@/components/admin/metronic/ui/sonner";
import { AdminConfirmProvider } from "@/components/admin/patterns/confirm-provider";
import { AdminContent } from "./AdminContent";
import { AdminFooter } from "./AdminFooter";
import { AdminHeader } from "./AdminHeader";
import { AdminLayoutProvider, type AdminLayoutConfig } from "./AdminLayoutProvider";
import { AdminSidebar } from "./AdminSidebar";

export function AdminLayout({
  config,
  children,
}: {
  config: AdminLayoutConfig;
  children: React.ReactNode;
}) {
  return (
    <AdminLayoutProvider config={config}>
      <AdminConfirmProvider>
        <div
          data-gitira-admin=""
          data-admin-theme={config.theme}
          lang={config.lang}
          dir={config.dir}
        >
          <div
            className={cn(
              "admin-shell demo1 flex min-h-dvh w-full bg-background font-sans text-foreground",
              config.collapsed && "admin-shell-collapsed",
            )}
          >
            <AdminSidebar variant="desktop" />
            <div className="admin-wrapper flex min-h-dvh min-w-0 flex-1 flex-col">
              <AdminHeader />
              <AdminContent>{children}</AdminContent>
              <AdminFooter />
            </div>
          </div>
          <Toaster theme={config.theme} dir={config.dir} position="bottom-center" />
        </div>
      </AdminConfirmProvider>
    </AdminLayoutProvider>
  );
}
