from datetime import timedelta
from django.conf import settings
from django.db.models import Exists, OuterRef, Q
from django.utils import timezone
from rest_framework import serializers

from apps.accounts.models import User
from apps.courses.models import Course
from apps.enquiries.models import (
    Enquiry,
    EnquiryAssignment,
    FollowUp,
    Interaction,
    normalize_phone,
)

ALLOWED_STATUS_TRANSITIONS = {
    Enquiry.Status.NEW: {
        Enquiry.Status.CONTACTED,
        Enquiry.Status.FOLLOW_UP_REQUIRED,
        Enquiry.Status.INTERESTED,
        Enquiry.Status.NOT_INTERESTED,
        Enquiry.Status.LOST,
    },
    Enquiry.Status.CONTACTED: {
        Enquiry.Status.FOLLOW_UP_REQUIRED,
        Enquiry.Status.INTERESTED,
        Enquiry.Status.NOT_INTERESTED,
        Enquiry.Status.LOST,
    },
    Enquiry.Status.FOLLOW_UP_REQUIRED: {
        Enquiry.Status.CONTACTED,
        Enquiry.Status.INTERESTED,
        Enquiry.Status.NOT_INTERESTED,
        Enquiry.Status.LOST,
    },
    Enquiry.Status.INTERESTED: {
        Enquiry.Status.FOLLOW_UP_REQUIRED,
        Enquiry.Status.NOT_INTERESTED,
        Enquiry.Status.LOST,
    },
    Enquiry.Status.NOT_INTERESTED: {
        Enquiry.Status.CONTACTED,
        Enquiry.Status.FOLLOW_UP_REQUIRED,
    },
    Enquiry.Status.LOST: {
        Enquiry.Status.CONTACTED,
        Enquiry.Status.FOLLOW_UP_REQUIRED,
    },
    Enquiry.Status.ADMISSION_CONFIRMED: set(),
}


def find_duplicate_enquiries(phone, course_id, viewer=None):
    """Return likely duplicate enquiries matching normalized phone + (same course OR active)."""
    target = normalize_phone(phone)
    if len(target) < 7:
        return []
    candidates = (
        Enquiry.objects.select_related("course", "assigned_counsellor")
        .exclude(status=Enquiry.Status.ADMISSION_CONFIRMED)
    )
    matches = []
    for enq in candidates:
        if normalize_phone(enq.phone) == target:
            if enq.course_id == course_id or enq.status not in Enquiry.CLOSED_STATUSES:
                can_view = (
                    viewer is None
                    or viewer.role != User.Role.COUNSELLOR
                    or enq.assigned_counsellor_id == viewer.id
                )
                matches.append(
                    {
                        "id": enq.id if can_view else None,
                        "can_view": can_view,
                        "enquiry_code": enq.enquiry_code if can_view else "Restricted",
                        "student_name": enq.student_name if can_view else "Existing Enquiry (Another Counsellor)",
                        "phone": enq.phone,
                        "course_name": enq.course.name,
                        "status": enq.status,
                        "status_display": enq.get_status_display(),
                        "assigned_counsellor_name": (
                            enq.assigned_counsellor.full_name if enq.assigned_counsellor else "Unassigned"
                        ),
                    }
                )
    return matches


def is_enquiry_unattended(enquiry, now=None):
    """True if NEW with no interaction beyond threshold OR has an overdue pending follow-up."""
    now = now or timezone.now()
    if enquiry.status in Enquiry.CLOSED_STATUSES:
        return False
    cutoff = now - timedelta(hours=settings.UNATTENDED_ENQUIRY_HOURS)
    if enquiry.status == Enquiry.Status.NEW and enquiry.created_at <= cutoff:
        if not enquiry.interactions.exists():
            return True
    return enquiry.follow_ups.filter(
        status=FollowUp.Status.PENDING, scheduled_for__lt=now
    ).exists()


class UserMiniSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()

    class Meta:
        model = User
        fields = ["id", "username", "full_name", "role"]


class EnquiryAssignmentSerializer(serializers.ModelSerializer):
    previous_counsellor_name = serializers.SerializerMethodField()
    new_counsellor_name = serializers.SerializerMethodField()
    assigned_by_name = serializers.CharField(source="assigned_by.full_name", read_only=True)

    class Meta:
        model = EnquiryAssignment
        fields = [
            "id",
            "previous_counsellor",
            "previous_counsellor_name",
            "new_counsellor",
            "new_counsellor_name",
            "assigned_by",
            "assigned_by_name",
            "reason",
            "assigned_at",
        ]

    def get_previous_counsellor_name(self, obj):
        return obj.previous_counsellor.full_name if obj.previous_counsellor else "Unassigned"

    def get_new_counsellor_name(self, obj):
        return obj.new_counsellor.full_name if obj.new_counsellor else "Unassigned"


class InteractionSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.CharField(source="recorded_by.full_name", read_only=True)
    channel_display = serializers.CharField(source="get_channel_display", read_only=True)
    new_status = serializers.ChoiceField(
        choices=Enquiry.Status.choices, required=False, write_only=True
    )
    next_follow_up_at = serializers.DateTimeField(required=False, allow_null=True, write_only=True)
    next_follow_up_mode = serializers.ChoiceField(
        choices=FollowUp.Mode.choices, required=False, write_only=True
    )
    next_follow_up_purpose = serializers.CharField(
        max_length=255, required=False, allow_blank=True, write_only=True
    )

    class Meta:
        model = Interaction
        fields = [
            "id",
            "enquiry",
            "recorded_by",
            "recorded_by_name",
            "channel",
            "channel_display",
            "notes",
            "customer_feedback",
            "interacted_at",
            "new_status",
            "next_follow_up_at",
            "next_follow_up_mode",
            "next_follow_up_purpose",
        ]
        read_only_fields = ["id", "enquiry", "recorded_by", "recorded_by_name", "channel_display"]


class FollowUpSerializer(serializers.ModelSerializer):
    enquiry_code = serializers.CharField(source="enquiry.enquiry_code", read_only=True)
    student_name = serializers.CharField(source="enquiry.student_name", read_only=True)
    phone = serializers.CharField(source="enquiry.phone", read_only=True)
    course_name = serializers.CharField(source="enquiry.course.name", read_only=True)
    assigned_to_name = serializers.CharField(source="assigned_to.full_name", read_only=True)
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)
    mode_display = serializers.CharField(source="get_mode_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    is_overdue = serializers.ReadOnlyField()

    class Meta:
        model = FollowUp
        fields = [
            "id",
            "enquiry",
            "enquiry_code",
            "student_name",
            "phone",
            "course_name",
            "assigned_to",
            "assigned_to_name",
            "created_by",
            "created_by_name",
            "scheduled_for",
            "mode",
            "mode_display",
            "status",
            "status_display",
            "purpose",
            "outcome_notes",
            "completed_at",
            "is_overdue",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "enquiry",
            "assigned_to",
            "created_by",
            "completed_at",
            "created_at",
            "is_overdue",
        ]


class EnquiryListSerializer(serializers.ModelSerializer):
    enquiry_code = serializers.ReadOnlyField()
    course_name = serializers.CharField(source="course.name", read_only=True)
    course_fee = serializers.DecimalField(source="course.fee", max_digits=10, decimal_places=2, read_only=True)
    source_display = serializers.CharField(source="get_source_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    assigned_counsellor_name = serializers.SerializerMethodField()
    created_by_name = serializers.CharField(source="created_by.full_name", read_only=True)
    next_follow_up = serializers.SerializerMethodField()
    is_unattended = serializers.SerializerMethodField()
    has_admission = serializers.SerializerMethodField()

    class Meta:
        model = Enquiry
        fields = [
            "id",
            "enquiry_code",
            "student_name",
            "parent_name",
            "phone",
            "email",
            "course",
            "course_name",
            "course_fee",
            "source",
            "source_display",
            "enquiry_date",
            "assigned_counsellor",
            "assigned_counsellor_name",
            "created_by",
            "created_by_name",
            "status",
            "status_display",
            "remarks",
            "next_follow_up",
            "is_unattended",
            "has_admission",
            "created_at",
            "updated_at",
        ]

    def get_assigned_counsellor_name(self, obj):
        return obj.assigned_counsellor.full_name if obj.assigned_counsellor else None

    def get_next_follow_up(self, obj):
        pending = [f for f in obj.follow_ups.all() if f.status == FollowUp.Status.PENDING]
        if not pending:
            return None
        earliest = min(pending, key=lambda f: f.scheduled_for)
        return {
            "id": earliest.id,
            "scheduled_for": earliest.scheduled_for,
            "mode": earliest.mode,
            "is_overdue": earliest.is_overdue,
        }

    def get_is_unattended(self, obj):
        now = timezone.now()
        if obj.status in Enquiry.CLOSED_STATUSES:
            return False
        cutoff = now - timedelta(hours=settings.UNATTENDED_ENQUIRY_HOURS)
        if obj.status == Enquiry.Status.NEW and obj.created_at <= cutoff:
            if not list(obj.interactions.all()):
                return True
        return any(
            f.status == FollowUp.Status.PENDING and f.scheduled_for < now
            for f in obj.follow_ups.all()
        )

    def get_has_admission(self, obj):
        return hasattr(obj, "admission")


class EnquiryDetailSerializer(EnquiryListSerializer):
    interactions = InteractionSerializer(many=True, read_only=True)
    follow_ups = FollowUpSerializer(many=True, read_only=True)
    assignments = EnquiryAssignmentSerializer(many=True, read_only=True)
    admission = serializers.SerializerMethodField()

    class Meta(EnquiryListSerializer.Meta):
        fields = EnquiryListSerializer.Meta.fields + [
            "interactions",
            "follow_ups",
            "assignments",
            "admission",
        ]

    def get_admission(self, obj):
        if not hasattr(obj, "admission"):
            return None
        adm = obj.admission
        return {
            "id": adm.id,
            "admission_ref": adm.admission_ref,
            "agreed_fee": str(adm.agreed_fee),
            "admission_date": adm.admission_date,
        }


class EnquiryWriteSerializer(serializers.ModelSerializer):
    confirm_duplicate = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = Enquiry
        fields = [
            "id",
            "student_name",
            "parent_name",
            "phone",
            "email",
            "course",
            "source",
            "enquiry_date",
            "status",
            "remarks",
            "confirm_duplicate",
        ]
        read_only_fields = ["id"]

    def validate_phone(self, value):
        cleaned = value.strip()
        if len(normalize_phone(cleaned)) < 7:
            raise serializers.ValidationError("Please enter a valid contact phone number.")
        return cleaned

    def validate_course(self, value):
        if self.instance is None and not value.is_active:
            raise serializers.ValidationError("Selected course is inactive and cannot be chosen for new enquiries.")
        if self.instance and self.instance.status == Enquiry.Status.ADMISSION_CONFIRMED:
            if value.pk != self.instance.course_id:
                raise serializers.ValidationError(
                    "Cannot change course after admission is confirmed."
                )
        return value

    def validate_status(self, new_status):
        request = self.context.get("request")
        if self.instance is None:
            if new_status != Enquiry.Status.NEW:
                raise serializers.ValidationError("New enquiries must start with status 'New'.")
            return new_status

        old_status = self.instance.status
        if new_status == old_status:
            return new_status
        if new_status == Enquiry.Status.ADMISSION_CONFIRMED:
            raise serializers.ValidationError(
                "Use the 'Convert to Admission' action to confirm an admission."
            )
        if old_status == Enquiry.Status.ADMISSION_CONFIRMED:
            raise serializers.ValidationError(
                "A confirmed admission enquiry cannot be reverted to another status."
            )
        allowed = ALLOWED_STATUS_TRANSITIONS.get(old_status, set())
        if new_status not in allowed:
            raise serializers.ValidationError(
                f"Cannot change status from '{self.instance.get_status_display()}' to "
                f"'{Enquiry.Status(new_status).label}'."
            )
        if old_status in Enquiry.REOPENABLE_STATUSES:
            if not request or request.user.role not in (User.Role.ADMIN, User.Role.ADMISSION_MANAGER):
                raise serializers.ValidationError(
                    "Only Admin or Admission Manager can reopen a Not Interested or Lost enquiry."
                )
        return new_status


class AssignEnquirySerializer(serializers.Serializer):
    counsellor_id = serializers.IntegerField()
    reason = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")

    def validate_counsellor_id(self, value):
        counsellor = User.objects.filter(
            pk=value, role=User.Role.COUNSELLOR, is_active=True
        ).first()
        if not counsellor:
            raise serializers.ValidationError("Selected user must be an active Admission Counsellor.")
        return counsellor


class ConvertEnquirySerializer(serializers.Serializer):
    admission_date = serializers.DateField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True, default="")
