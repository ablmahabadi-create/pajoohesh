import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import "@/styles/admin/metronic.css";
import "@/styles/admin/theme.css";
import "@/styles/admin/layout.css";

export const metadata = {
  title: "پنل مدیریت | گیتیرا",
  description: "Management interface for Gitira",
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
