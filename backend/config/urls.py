from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from django.views.decorators.http import require_safe


@require_safe
def health_check(request):
    return JsonResponse({"status": "ok", "application": "EnquiryFlow API"})


urlpatterns = [
    path("", health_check, name="health-check"),
    path("admin/", admin.site.urls),
    path("api/", include("apps.accounts.urls")),
    path("api/", include("apps.courses.urls")),
    path("api/", include("apps.enquiries.urls")),
    path("api/", include("apps.admissions.urls")),
    path("api/dashboard/", include("apps.dashboard.urls")),
]
