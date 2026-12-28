"use client";

import Link from "next/link";
import { adminText } from "@/config/admin/navigation";
import { useAdminLayout } from "./AdminLayoutProvider";

export function AdminFooter() {
  const { lang } = useAdminLayout();
  const year = new Date().getFullYear();

  return (
    <footer className="m-0 border-t border-border bg-background p-0 text-muted-foreground">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>{year} ©</span>
          <span>{adminText(lang, "گیتیرا · مرکز مدیریت پژوهشی", "Gitira · Research Administration")}</span>
        </div>
        <Link
          href={`/${lang}`}
          className="font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary"
        >
          {adminText(lang, "مشاهده سایت", "View site")}
        </Link>
      </div>
    </footer>
  );
}
