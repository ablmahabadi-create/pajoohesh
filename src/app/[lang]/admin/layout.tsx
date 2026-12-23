import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata = {
  title: "Admin Console | پژوهش‌نامه اطلس مکانیکال",
  description: "Management interface for Pajoohnama Mechanical Atlas",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminShell>
      {children}
    </AdminShell>
  );
}
