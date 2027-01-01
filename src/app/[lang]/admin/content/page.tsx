"use client";

import { usePathname } from "next/navigation";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { RecordsPage } from "@/components/admin/records/records-page";

export default function ContentPage() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const { caps } = useAdminAccess();
  const resources = [
    ...(caps.isAdmin || caps.canEdit
      ? [
          { value: "opportunities", label: en ? "Opportunities" : "فرصت‌ها" },
          { value: "conferences", label: en ? "Conferences" : "همایش‌ها" },
        ]
      : []),
    ...(caps.isAdmin || caps.canManageSources ? [{ value: "sources", label: en ? "Sources" : "منابع" }] : []),
    ...(caps.isAdmin || caps.canEdit
      ? [{ value: "conference-indexings", label: en ? "Conference indexing" : "نمایه‌های همایش" }]
      : []),
  ];

  return (
    <RecordsPage
      en={en}
      title={en ? "Research content" : "مدیریت محتوای پژوهشی"}
      description={
        en
          ? "Review and edit the recorded opportunities, conferences and sources. Every change is validated by the server."
          : "فرصت‌ها، همایش‌ها و منابع ثبت‌شده را بررسی و ویرایش کنید. اعتبارسنجی هر تغییر در سرور انجام می‌شود."
      }
      resources={resources}
      canCreate={caps.isAdmin || caps.canEdit}
    />
  );
}
