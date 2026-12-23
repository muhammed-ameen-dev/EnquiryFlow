from django.db.models import Count, ProtectedError, Q
from rest_framework import status, viewsets
from rest_framework.response import Response

from apps.accounts.permissions import CoursePermission
from apps.courses.models import Course
from apps.courses.serializers import CourseSerializer


class CourseViewSet(viewsets.ModelViewSet):
    """Course catalog: readable by all authenticated roles, writable by Admin only."""

    serializer_class = CourseSerializer
    permission_classes = [CoursePermission]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = Course.objects.annotate(enquiry_count=Count("enquiries", distinct=True))
        is_active = self.request.query_params.get("is_active")
        search = self.request.query_params.get("search")
        if is_active in ("true", "false"):
            qs = qs.filter(is_active=(is_active == "true"))
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(code__icontains=search))
        return qs

    def destroy(self, request, *args, **kwargs):
        course = self.get_object()
        try:
            course.delete()
        except ProtectedError:
            return Response(
                {
                    "detail": (
                        "Cannot delete this course because enquiries or admissions reference it. "
                        "Mark it inactive instead to hide it from new enquiry forms."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
