"use client";

import { usePathname } from "next/navigation";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { RecordsPage } from "@/components/admin/records/records-page";

export default function QueuePage() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const { caps } = useAdminAccess();

  return (
    <RecordsPage
      en={en}
      queue
      title={en ? "Editorial queue" : "صف تحریریه"}
      description={
        en
          ? "Drafts, records awaiting review and open revisions. Approve, request changes, publish or archive from a single surface."
          : "پیش‌نویس‌ها، رکوردهای در انتظار بررسی و نسخه‌های باز. تأیید، درخواست اصلاح، انتشار و بایگانی از یک صفحه."
      }
      resources={[
        { value: "opportunities", label: en ? "Opportunities" : "فرصت‌ها" },
        { value: "conferences", label: en ? "Conferences" : "همایش‌ها" },
      ]}
      canCreate={caps.isAdmin || caps.canEdit}
    />
  );
}
