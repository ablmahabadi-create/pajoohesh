"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { UserForm } from "@/components/admin/users/user-form";
import { ALLOWED_ROLES } from "@/lib/admin-session";

export default function CreateUserPage() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const router = useRouter();
  const { caps, roles, isSuperuser } = useAdminAccess();
  const privileged = isSuperuser || roles.includes("Super Admin");
  const grantable = ALLOWED_ROLES.filter((role) => privileged || (role !== "Admin" && role !== "Super Admin"));

  return (
    <div className="mx-auto w-full max-w-3xl">
      <UserForm
        mode="create"
        en={en}
        grantableRoles={grantable}
        canEdit={caps.isAdmin}
        onCreated={(id) => {
          router.push(`/${en ? "en" : "fa"}/admin/users/${id}`);
        }}
      />
    </div>
  );
}
