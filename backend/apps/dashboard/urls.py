from django.urls import path

from apps.dashboard.views import (
    AccountsDashboardView,
    AdminDashboardView,
    CounsellorDashboardView,
    DirectorDashboardView,
    ManagerDashboardView,
)

urlpatterns = [
    path("director/", DirectorDashboardView.as_view(), name="dashboard-director"),
    path("admin/", AdminDashboardView.as_view(), name="dashboard-admin"),
    path("manager/", ManagerDashboardView.as_view(), name="dashboard-manager"),
    path("counsellor/", CounsellorDashboardView.as_view(), name="dashboard-counsellor"),
    path("accounts/", AccountsDashboardView.as_view(), name="dashboard-accounts"),
]
