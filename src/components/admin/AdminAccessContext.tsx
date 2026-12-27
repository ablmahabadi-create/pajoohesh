"use client";

import { createContext, useContext } from "react";
import { EMPTY_CAPABILITIES, type AdminCapabilities } from "@/lib/admin-roles";

type AdminAccessValue = { roles: string[]; isSuperuser: boolean; caps: AdminCapabilities };

const AdminAccessContext = createContext<AdminAccessValue>({
  roles: [],
  isSuperuser: false,
  caps: EMPTY_CAPABILITIES,
});

export const AdminAccessProvider = AdminAccessContext.Provider;

export function useAdminAccess(): AdminAccessValue {
  return useContext(AdminAccessContext);
}
