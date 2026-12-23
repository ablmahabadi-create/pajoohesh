import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/**
 * Shared status notice for list and detail pages: empty results, API errors
 * and informational states. Keeps role, icon and title consistent.
 */
export function StateNotice({
  tone = "info",
  icon: Icon,
  title,
  children,
}: {
  tone?: "info" | "error" | "warning";
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={`notice notice--${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <strong className="notice-title">
        {Icon && <Icon size={17} aria-hidden="true" />}
        {title}
      </strong>
      {children}
    </div>
  );
}
