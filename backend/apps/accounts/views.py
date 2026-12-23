from django.contrib.auth import authenticate
from django.db.models import Count, Q
from rest_framework import generics, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdmin, IsAdminOrManager
from apps.accounts.serializers import (
    CounsellorWorkloadSerializer,
    LoginSerializer,
    UserManageSerializer,
    UserPublicSerializer,
)
from apps.enquiries.models import Enquiry


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        username = serializer.validated_data["username"]
        password = serializer.validated_data["password"]

        # Check inactive user explicitly so feedback is clear without leaking unknown usernames.
        existing = User.objects.filter(username__iexact=username).first()
        if existing and not existing.is_active and existing.check_password(password):
            return Response(
                {"detail": "Your account is deactivated. Contact Admin."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = authenticate(request, username=existing.username if existing else username, password=password)
        if not user:
            return Response(
                {"detail": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {
                "token": token.key,
                "user": UserPublicSerializer(user).data,
            }
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({"detail": "Logged out successfully."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserPublicSerializer(request.user).data)


class UserViewSet(viewsets.ModelViewSet):
    """Admin-only user & role management (no hard delete; use toggle-active)."""

    serializer_class = UserManageSerializer
    permission_classes = [IsAdmin]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        qs = User.objects.all()
        role = self.request.query_params.get("role")
        is_active = self.request.query_params.get("is_active")
        search = self.request.query_params.get("search")
        if role:
            qs = qs.filter(role=role)
        if is_active in ("true", "false"):
            qs = qs.filter(is_active=(is_active == "true"))
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(email__icontains=search)
            )
        return qs

    @action(detail=True, methods=["post"], url_path="toggle-active")
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        if user.pk == request.user.pk:
            return Response(
                {"detail": "You cannot deactivate your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.is_active = not user.is_active
        user.save(update_fields=["is_active", "updated_at"])

        warning = None
        open_enquiries_count = 0
        if not user.is_active:
            # Immediately invalidate any active auth tokens on deactivation.
            Token.objects.filter(user=user).delete()
            if user.role == User.Role.COUNSELLOR:
                open_enquiries_count = Enquiry.objects.filter(
                    assigned_counsellor=user
                ).exclude(status__in=Enquiry.CLOSED_STATUSES).count()
                if open_enquiries_count:
                    warning = (
                        f"This counsellor still has {open_enquiries_count} open enquiries. "
                        "Please reassign them to another active counsellor."
                    )

        return Response(
            {
                "user": UserManageSerializer(user).data,
                "open_enquiries_count": open_enquiries_count,
                "warning": warning,
            }
        )


class CounsellorListView(generics.ListAPIView):
    """Active counsellor list with live workload counts for assignment dropdowns."""

    serializer_class = CounsellorWorkloadSerializer
    permission_classes = [IsAdminOrManager]

    def get_queryset(self):
        return (
            User.objects.filter(role=User.Role.COUNSELLOR, is_active=True)
            .annotate(
                total_enquiries=Count("assigned_enquiries", distinct=True),
                open_enquiries=Count(
                    "assigned_enquiries",
                    filter=~Q(assigned_enquiries__status__in=Enquiry.CLOSED_STATUSES),
                    distinct=True,
                ),
                confirmed_admissions=Count(
                    "assigned_enquiries",
                    filter=Q(assigned_enquiries__status=Enquiry.Status.ADMISSION_CONFIRMED),
                    distinct=True,
                ),
            )
            .order_by("first_name", "username")
        )
