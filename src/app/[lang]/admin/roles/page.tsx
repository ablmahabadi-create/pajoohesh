"use client";

import { usePathname } from "next/navigation";
import { RoleDirectory } from "@/components/admin/roles/role-directory";

export default function RolesPage() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  return <RoleDirectory en={en} />;
}
