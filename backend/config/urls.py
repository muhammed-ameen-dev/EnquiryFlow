from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("apps.accounts.urls")),
    path("api/", include("apps.courses.urls")),
    path("api/", include("apps.enquiries.urls")),
    path("api/", include("apps.admissions.urls")),
    path("api/dashboard/", include("apps.dashboard.urls")),
]
