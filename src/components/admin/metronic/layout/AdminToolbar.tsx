"use client";

import { AdminBreadcrumb } from "./AdminBreadcrumb";
import { useAdminLayout } from "./AdminLayoutProvider";

export function AdminToolbar({ children }: { children?: React.ReactNode }) {
  const { pageTitle } = useAdminLayout();

  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pb-5 pt-5 lg:pb-7 lg:pt-7">
      <div className="min-w-0">
        <AdminBreadcrumb className="mb-2.5 lg:hidden" />
        <h1 className="m-0 text-xl font-bold leading-tight tracking-tight text-foreground lg:text-2xl">
          {pageTitle}
        </h1>
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2.5">{children}</div> : null}
    </div>
  );
}
