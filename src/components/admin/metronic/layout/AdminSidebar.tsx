"use client";

import { adminText } from "@/config/admin/navigation";
import { AdminSidebarHeader } from "./AdminSidebarHeader";
import { AdminSidebarMenu } from "./AdminSidebarMenu";
import { useAdminLayout } from "./AdminLayoutProvider";

export function AdminSidebar({ variant }: { variant: "desktop" | "mobile" }) {
  const { lang } = useAdminLayout();

  return (
    <aside
      className={variant === "desktop" ? "admin-sidebar admin-sidebar--desktop" : "admin-sidebar admin-sidebar--mobile"}
      aria-label={adminText(lang, "منوی مدیریت", "Admin menu")}
    >
      <AdminSidebarHeader variant={variant} />
      <div className="admin-sidebar-scroll">
        <AdminSidebarMenu variant={variant} />
      </div>
    </aside>
  );
}
