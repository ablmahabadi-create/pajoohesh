from rest_framework.permissions import BasePermission


ROLE_GROUPS = {
    "admin": {"Super Admin", "Admin"},
    "editor": {"Editor"},
    "reviewer": {"Reviewer"},
    "source_manager": {"Source Manager"},
    "support": {"Support"},
}


def user_has_role(user, role: str) -> bool:
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    return user.groups.filter(name__in=ROLE_GROUPS.get(role, set())).exists()


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return user_has_role(request.user, "admin")


class IsEditor(BasePermission):
    def has_permission(self, request, view):
        return user_has_role(request.user, "admin") or user_has_role(request.user, "editor")


class IsReviewer(BasePermission):
    def has_permission(self, request, view):
        return (
            user_has_role(request.user, "admin")
            or user_has_role(request.user, "editor")
            or user_has_role(request.user, "reviewer")
        )


class IsSourceManager(BasePermission):
    def has_permission(self, request, view):
        return user_has_role(request.user, "admin") or user_has_role(request.user, "source_manager")


class IsOwnerOrStaff(BasePermission):
    def has_object_permission(self, request, view, obj):
        if user_has_role(request.user, "admin") or user_has_role(request.user, "support"):
            return True
        return getattr(obj, "user_id", None) == getattr(request.user, "id", None)
