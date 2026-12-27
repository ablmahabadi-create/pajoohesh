export const STAFF_ROLES = ["Super Admin", "Admin", "Editor", "Reviewer", "Source Manager", "Support"] as const;

export type AdminCapabilities = {
  isAdmin: boolean;
  canEdit: boolean;
  canReview: boolean;
  canPublish: boolean;
  canDeleteDraft: boolean;
  canManageSources: boolean;
  canUseImports: boolean;
  canAccessInbox: boolean;
  canAccessContent: boolean;
  isStaff: boolean;
  landing: string;
};

export function getAdminCapabilities(roles: string[], isSuperuser: boolean): AdminCapabilities {
  const isAdmin = isSuperuser || roles.includes("Super Admin") || roles.includes("Admin");
  const canEdit = isAdmin || roles.includes("Editor");
  const canReview = canEdit || roles.includes("Reviewer");
  const canManageSources = isAdmin || roles.includes("Source Manager");
  const canAccessContent = isAdmin || canEdit || canManageSources;
  const isStaff = isAdmin || canEdit || canReview || canManageSources || roles.includes("Support");
  const landing = isAdmin ? "" : canEdit ? "/content" : canReview ? "/queue" : canManageSources ? "/content" : "/profile";
  return {
    isAdmin,
    canEdit,
    canReview,
    canPublish: canEdit,
    canDeleteDraft: isAdmin,
    canManageSources,
    canUseImports: canEdit,
    canAccessInbox: canReview,
    canAccessContent,
    isStaff,
    landing,
  };
}

export const EMPTY_CAPABILITIES = getAdminCapabilities([], false);
