"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { UserForm } from "@/components/admin/users/user-form";

export default function CreateUserPage() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const router = useRouter();
  const { caps } = useAdminAccess();

  return (
    <div className="mx-auto w-full max-w-3xl">
      <UserForm
        mode="create"
        en={en}
        canEdit={caps.isAdmin}
        onCreated={(id) => {
          router.push(`/${en ? "en" : "fa"}/admin/users/${id}`);
        }}
      />
    </div>
  );
}
