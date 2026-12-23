from datetime import timedelta
from django.conf import settings
from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.models import User
from apps.accounts.permissions import EnquiryPermission, FollowUpPermission, IsAdminOrManager
from apps.admissions.models import Admission
from apps.admissions.serializers import AdmissionSerializer
from apps.enquiries.models import Enquiry, EnquiryAssignment, FollowUp, Interaction
from apps.enquiries.serializers import (
    ALLOWED_STATUS_TRANSITIONS,
    AssignEnquirySerializer,
    ConvertEnquirySerializer,
    EnquiryDetailSerializer,
    EnquiryListSerializer,
    EnquiryWriteSerializer,
    FollowUpSerializer,
    InteractionSerializer,
    find_duplicate_enquiries,
)


def annotate_unattended_qs(qs):
    """Filter queryset to enquiries that are unattended (stale NEW or overdue follow-up)."""
    now = timezone.now()
    cutoff = now - timedelta(hours=settings.UNATTENDED_ENQUIRY_HOURS)
    has_interaction = Interaction.objects.filter(enquiry=OuterRef("pk"))
    has_overdue_followup = FollowUp.objects.filter(
        enquiry=OuterRef("pk"),
        status=FollowUp.Status.PENDING,
        scheduled_for__lt=now,
    )
    return (
        qs.exclude(status__in=Enquiry.CLOSED_STATUSES)
        .annotate(
            _has_interaction=Exists(has_interaction),
            _has_overdue=Exists(has_overdue_followup),
        )
        .filter(
            Q(status=Enquiry.Status.NEW, created_at__lte=cutoff, _has_interaction=False)
            | Q(_has_overdue=True)
        )
    )


class EnquiryViewSet(viewsets.ModelViewSet):
    """Core Enquiry CRUD + manual assign/reassign, interactions, follow-ups & conversion."""

    permission_classes = [EnquiryPermission]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        qs = Enquiry.objects.select_related(
            "course", "assigned_counsellor", "created_by"
        ).prefetch_related(
            "follow_ups",
            "follow_ups__assigned_to",
            "follow_ups__created_by",
            "interactions",
            "interactions__recorded_by",
            "assignments",
            "assignments__previous_counsellor",
            "assignments__new_counsellor",
            "assignments__assigned_by",
        )
        # Strict server-side ownership scoping for counsellors
        if user.role == User.Role.COUNSELLOR:
            qs = qs.filter(assigned_counsellor=user)

        params = self.request.query_params
        if params.get("status"):
            qs = qs.filter(status=params["status"])
        if params.get("source"):
            qs = qs.filter(source=params["source"])
        if params.get("course"):
            qs = qs.filter(course_id=params["course"])
        if params.get("assigned_counsellor"):
            qs = qs.filter(assigned_counsellor_id=params["assigned_counsellor"])
        if params.get("unassigned") == "true":
            qs = qs.filter(assigned_counsellor__isnull=True)
        if params.get("unattended") == "true":
            qs = annotate_unattended_qs(qs)
        if params.get("date_from"):
            qs = qs.filter(enquiry_date__gte=params["date_from"])
        if params.get("date_to"):
            qs = qs.filter(enquiry_date__lte=params["date_to"])
        if params.get("search"):
            s = params["search"].strip()
            qs = qs.filter(
                Q(student_name__icontains=s)
                | Q(parent_name__icontains=s)
                | Q(phone__icontains=s)
                | Q(email__icontains=s)
            )
        return qs

    def get_serializer_class(self):
        if self.action == "retrieve":
            return EnquiryDetailSerializer
        if self.action in ("create", "partial_update", "update"):
            return EnquiryWriteSerializer
        return EnquiryListSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        confirm_duplicate = serializer.validated_data.pop("confirm_duplicate", False)
        phone = serializer.validated_data["phone"]
        course = serializer.validated_data["course"]

        if not confirm_duplicate:
            matches = find_duplicate_enquiries(phone, course.id, viewer=request.user)
            if matches:
                return Response(
                    {
                        "code": "POSSIBLE_DUPLICATE",
                        "detail": (
                            f"Found {len(matches)} likely duplicate enquiry record(s) with this phone number. "
                            "Review existing records or confirm to create a new enquiry anyway."
                        ),
                        "matches": matches,
                    },
                    status=status.HTTP_409_CONFLICT,
                )

        # Finalized Phase 1 rule: Counsellor-created auto-assigns; Admin/Manager starts unassigned.
        assigned = request.user if request.user.role == User.Role.COUNSELLOR else None
        with transaction.atomic():
            enquiry = serializer.save(created_by=request.user, assigned_counsellor=assigned)
            if assigned:
                EnquiryAssignment.objects.create(
                    enquiry=enquiry,
                    previous_counsellor=None,
                    new_counsellor=assigned,
                    assigned_by=request.user,
                    reason="Auto-assigned on creation by counsellor",
                )

        enquiry = self.get_queryset().get(pk=enquiry.pk)
        return Response(
            EnquiryDetailSerializer(enquiry, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.validated_data.pop("confirm_duplicate", None)
        enquiry = serializer.save()
        enquiry = self.get_queryset().get(pk=enquiry.pk)
        return Response(EnquiryDetailSerializer(enquiry, context={"request": request}).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminOrManager])
    def assign(self, request, pk=None):
        enquiry = self.get_object()
        if enquiry.status == Enquiry.Status.ADMISSION_CONFIRMED:
            return Response(
                {"detail": "Cannot reassign an enquiry after admission is confirmed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = AssignEnquirySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_counsellor = serializer.validated_data["counsellor_id"]
        reason = serializer.validated_data["reason"]

        if enquiry.assigned_counsellor_id == new_counsellor.id:
            return Response(
                {"detail": f"Enquiry is already assigned to {new_counsellor.full_name}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            previous = enquiry.assigned_counsellor
            enquiry.assigned_counsellor = new_counsellor
            enquiry.save(update_fields=["assigned_counsellor", "updated_at"])

            EnquiryAssignment.objects.create(
                enquiry=enquiry,
                previous_counsellor=previous,
                new_counsellor=new_counsellor,
                assigned_by=request.user,
                reason=reason or ("Initial assignment" if previous is None else "Reassigned"),
            )

            # Move PENDING follow-ups to the new owner; completed history stays intact.
            enquiry.follow_ups.filter(status=FollowUp.Status.PENDING).update(
                assigned_to=new_counsellor
            )

        enquiry = self.get_queryset().get(pk=enquiry.pk)
        return Response(EnquiryDetailSerializer(enquiry, context={"request": request}).data)

    @action(detail=True, methods=["post"], url_path="interactions")
    def add_interaction(self, request, pk=None):
        enquiry = self.get_object()
        serializer = InteractionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_status = serializer.validated_data.pop("new_status", None)
        next_fu_at = serializer.validated_data.pop("next_follow_up_at", None)
        next_fu_mode = serializer.validated_data.pop("next_follow_up_mode", FollowUp.Mode.CALL)
        next_fu_purpose = serializer.validated_data.pop("next_follow_up_purpose", "")

        if new_status and new_status != enquiry.status:
            if new_status == Enquiry.Status.ADMISSION_CONFIRMED:
                return Response(
                    {"detail": "Use 'Convert to Admission' to confirm an admission."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if enquiry.status == Enquiry.Status.ADMISSION_CONFIRMED:
                return Response(
                    {"detail": "Cannot change status of a confirmed admission."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if new_status not in ALLOWED_STATUS_TRANSITIONS.get(enquiry.status, set()):
                return Response(
                    {"detail": f"Invalid status transition from {enquiry.get_status_display()}."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if enquiry.status in Enquiry.REOPENABLE_STATUSES and request.user.role not in (
                User.Role.ADMIN,
                User.Role.ADMISSION_MANAGER,
            ):
                return Response(
                    {"detail": "Only Admin or Admission Manager can reopen closed enquiries."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        if next_fu_at and enquiry.status == Enquiry.Status.ADMISSION_CONFIRMED:
            return Response(
                {"detail": "Cannot schedule a follow-up for a confirmed admission."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            interaction = serializer.save(enquiry=enquiry, recorded_by=request.user)
            if new_status and new_status != enquiry.status:
                enquiry.status = new_status
                enquiry.save(update_fields=["status", "updated_at"])
            elif enquiry.status == Enquiry.Status.NEW:
                # Auto-advance from NEW to CONTACTED when first interaction is logged.
                enquiry.status = Enquiry.Status.CONTACTED
                enquiry.save(update_fields=["status", "updated_at"])

            if next_fu_at:
                assignee = enquiry.assigned_counsellor or request.user
                FollowUp.objects.create(
                    enquiry=enquiry,
                    assigned_to=assignee,
                    created_by=request.user,
                    scheduled_for=next_fu_at,
                    mode=next_fu_mode,
                    purpose=next_fu_purpose or "Follow-up after interaction",
                )

        enquiry = self.get_queryset().get(pk=enquiry.pk)
        return Response(
            {
                "interaction": InteractionSerializer(interaction).data,
                "enquiry": EnquiryDetailSerializer(enquiry, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="follow-ups")
    def add_follow_up(self, request, pk=None):
        enquiry = self.get_object()
        if enquiry.status == Enquiry.Status.ADMISSION_CONFIRMED:
            return Response(
                {"detail": "Cannot schedule a follow-up for a confirmed admission."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = FollowUpSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        assignee = enquiry.assigned_counsellor or request.user
        follow_up = serializer.save(
            enquiry=enquiry,
            assigned_to=assignee,
            created_by=request.user,
        )
        return Response(FollowUpSerializer(follow_up).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def convert(self, request, pk=None):
        serializer = ConvertEnquirySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            enquiry = Enquiry.objects.select_for_update().select_related("course").get(pk=self.get_object().pk)
            if hasattr(enquiry, "admission"):
                return Response(
                    {"detail": f"Already converted as {enquiry.admission.admission_ref}."},
                    status=status.HTTP_409_CONFLICT,
                )
            if enquiry.status != Enquiry.Status.INTERESTED:
                return Response(
                    {
                        "detail": (
                            "Only enquiries with status 'Interested' can be converted into an admission. "
                            "Please update the enquiry status to 'Interested' first."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            admission = Admission.objects.create(
                enquiry=enquiry,
                course=enquiry.course,
                agreed_fee=enquiry.course.fee,  # Fee snapshot at conversion time
                admission_date=serializer.validated_data.get("admission_date") or timezone.localdate(),
                converted_by=request.user,
                notes=serializer.validated_data.get("notes", ""),
            )
            enquiry.status = Enquiry.Status.ADMISSION_CONFIRMED
            enquiry.save(update_fields=["status", "updated_at"])

            # Cancel remaining pending follow-ups to avoid phantom overdue reminders.
            pending_qs = enquiry.follow_ups.filter(status=FollowUp.Status.PENDING)
            for fu in pending_qs:
                fu.status = FollowUp.Status.CANCELLED
                note = "Auto-cancelled on admission confirmation."
                fu.outcome_notes = f"{fu.outcome_notes}\n{note}".strip()
                fu.save(update_fields=["status", "outcome_notes"])

        enquiry = self.get_queryset().get(pk=enquiry.pk)
        return Response(
            {
                "admission": AdmissionSerializer(admission).data,
                "enquiry": EnquiryDetailSerializer(enquiry, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class FollowUpViewSet(viewsets.ModelViewSet):
    """View and update follow-up tasks with overdue/upcoming/today buckets."""

    serializer_class = FollowUpSerializer
    permission_classes = [FollowUpPermission]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        qs = FollowUp.objects.select_related(
            "enquiry", "enquiry__course", "assigned_to", "created_by"
        )
        if user.role == User.Role.COUNSELLOR:
            qs = qs.filter(assigned_to=user)

        params = self.request.query_params
        now = timezone.now()
        today = timezone.localdate()

        bucket = params.get("bucket")
        if bucket == "overdue":
            qs = qs.filter(status=FollowUp.Status.PENDING, scheduled_for__lt=now)
        elif bucket == "today":
            qs = qs.filter(
                status=FollowUp.Status.PENDING,
                scheduled_for__date=today,
                scheduled_for__gte=now,
            )
        elif bucket == "upcoming":
            qs = qs.filter(status=FollowUp.Status.PENDING, scheduled_for__gte=now)
        elif bucket == "completed":
            qs = qs.filter(status=FollowUp.Status.COMPLETED).order_by("-completed_at", "-scheduled_for")

        if params.get("status"):
            qs = qs.filter(status=params["status"])
        if params.get("assigned_to"):
            qs = qs.filter(assigned_to_id=params["assigned_to"])
        return qs

    def partial_update(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.status == FollowUp.Status.CANCELLED and instance.enquiry.status == Enquiry.Status.ADMISSION_CONFIRMED:
            return Response(
                {"detail": "Cannot modify a follow-up cancelled upon admission confirmation."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data.get("status", instance.status)
        save_kwargs = {}
        if new_status == FollowUp.Status.COMPLETED and instance.status != FollowUp.Status.COMPLETED:
            save_kwargs["completed_at"] = timezone.now()
        follow_up = serializer.save(**save_kwargs)
        return Response(FollowUpSerializer(follow_up).data)
