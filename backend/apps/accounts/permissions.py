from rest_framework.permissions import BasePermission, SAFE_METHODS

from apps.accounts.models import User


class HasRolePermission(BasePermission):
    """Base permission checking authenticated active user against explicit CRM roles."""

    allowed_roles = ()
    read_only_roles = ()

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        if request.method in SAFE_METHODS:
            return user.role in self.allowed_roles or user.role in self.read_only_roles
        return user.role in self.allowed_roles


class IsDirector(HasRolePermission):
    read_only_roles = (User.Role.DIRECTOR,)


class IsAdmin(HasRolePermission):
    allowed_roles = (User.Role.ADMIN,)


class IsAdmissionManager(HasRolePermission):
    allowed_roles = (User.Role.ADMISSION_MANAGER,)


class IsAdminOrManager(HasRolePermission):
    allowed_roles = (User.Role.ADMIN, User.Role.ADMISSION_MANAGER)


class IsCounsellor(HasRolePermission):
    allowed_roles = (User.Role.COUNSELLOR,)


class IsAccounts(HasRolePermission):
    allowed_roles = (User.Role.ACCOUNTS,)


class IsAccountsOrDirectorReadOnly(HasRolePermission):
    allowed_roles = (User.Role.ACCOUNTS,)
    read_only_roles = (User.Role.DIRECTOR,)


class CoursePermission(HasRolePermission):
    allowed_roles = (User.Role.ADMIN,)
    read_only_roles = (
        User.Role.DIRECTOR,
        User.Role.ADMISSION_MANAGER,
        User.Role.COUNSELLOR,
        User.Role.ACCOUNTS,
    )


class EnquiryPermission(HasRolePermission):
    allowed_roles = (
        User.Role.ADMIN,
        User.Role.ADMISSION_MANAGER,
        User.Role.COUNSELLOR,
    )
    read_only_roles = (User.Role.DIRECTOR,)


class FollowUpPermission(HasRolePermission):
    allowed_roles = (
        User.Role.ADMIN,
        User.Role.ADMISSION_MANAGER,
        User.Role.COUNSELLOR,
    )
    read_only_roles = (User.Role.DIRECTOR,)


class AdmissionReadPermission(HasRolePermission):
    read_only_roles = (
        User.Role.DIRECTOR,
        User.Role.ADMIN,
        User.Role.ADMISSION_MANAGER,
        User.Role.COUNSELLOR,
        User.Role.ACCOUNTS,
    )
