"use client";

import pageStyles from "@/app/[lang]/admin/admin.module.css";
import { cn } from "@/lib/admin/utils";
import { AdminToolbar } from "./AdminToolbar";

export function AdminContent({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 sm:px-6 lg:px-8">
        <AdminToolbar />
        <div
          className={cn(
            pageStyles.adminMain,
            "admin-legacy-page m-0 w-full min-w-0 max-w-none p-0",
          )}
        >
          {children}
        </div>
      </div>
    </main>
  );
}
