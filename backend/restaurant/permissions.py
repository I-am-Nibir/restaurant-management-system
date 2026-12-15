from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import Profile, user_role

class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return user_role(request.user) == Profile.Role.ADMIN

class IsAdminOrStaff(BasePermission):
    def has_permission(self, request, view):
        return user_role(request.user) in (Profile.Role.ADMIN, Profile.Role.STAFF)

class IsAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return user_role(request.user) == Profile.Role.ADMIN
