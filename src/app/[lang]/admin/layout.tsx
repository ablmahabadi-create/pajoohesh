import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata = {
  title: "پنل مدیریت | پژوه‌نما",
  description: "Management interface for PajouhNama",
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
