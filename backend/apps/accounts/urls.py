from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.accounts.views import (
    CounsellorListView,
    LoginView,
    LogoutView,
    MeView,
    UserViewSet,
)

router = DefaultRouter()
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("users/counsellors/", CounsellorListView.as_view(), name="counsellor-list"),
    path("", include(router.urls)),
]
