import re
from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.courses.models import Course


def normalize_phone(phone):
    """Strip non-digits and keep trailing 10 digits for Indian phone comparison."""
    digits = re.sub(r"\D", "", phone or "")
    return digits[-10:] if len(digits) > 10 else digits


class Enquiry(models.Model):
    """Centralised student/parent enquiry record."""

    class Source(models.TextChoices):
        WALK_IN = "WALK_IN", "Walk-in"
        PHONE = "PHONE", "Phone call"
        WEBSITE = "WEBSITE", "Website"
        OTHER = "OTHER", "Other / Referral"

    class Status(models.TextChoices):
        NEW = "NEW", "New"
        CONTACTED = "CONTACTED", "Contacted"
        INTERESTED = "INTERESTED", "Interested"
        FOLLOW_UP_REQUIRED = "FOLLOW_UP_REQUIRED", "Follow-up Required"
        NOT_INTERESTED = "NOT_INTERESTED", "Not Interested"
        LOST = "LOST", "Lost"
        ADMISSION_CONFIRMED = "ADMISSION_CONFIRMED", "Admission Confirmed"

    CLOSED_STATUSES = (
        Status.NOT_INTERESTED,
        Status.LOST,
        Status.ADMISSION_CONFIRMED,
    )
    REOPENABLE_STATUSES = (Status.NOT_INTERESTED, Status.LOST)

    student_name = models.CharField(max_length=120)
    parent_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=20, db_index=True)
    email = models.EmailField(blank=True)
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        related_name="enquiries",
    )
    source = models.CharField(max_length=20, choices=Source.choices)
    enquiry_date = models.DateField(default=timezone.localdate, db_index=True)
    assigned_counsellor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_enquiries",
        limit_choices_to={"role": "COUNSELLOR"},
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_enquiries",
    )
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    remarks = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Enquiries"
        indexes = [
            models.Index(fields=["status", "assigned_counsellor"]),
            models.Index(fields=["phone", "course"]),
        ]

    @property
    def enquiry_code(self):
        return f"ENQ-{self.pk:04d}" if self.pk else "ENQ-NEW"

    @property
    def normalized_phone(self):
        return normalize_phone(self.phone)

    def __str__(self):
        return f"{self.enquiry_code} - {self.student_name}"


class EnquiryAssignment(models.Model):
    """Audit log for manual assignment and reassignment actions."""

    enquiry = models.ForeignKey(
        Enquiry,
        on_delete=models.CASCADE,
        related_name="assignments",
    )
    previous_counsellor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignments_from",
    )
    new_counsellor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assignments_to",
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="assignments_made",
    )
    reason = models.CharField(max_length=255, blank=True)
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-assigned_at"]

    def __str__(self):
        return f"{self.enquiry.enquiry_code}: {self.previous_counsellor} -> {self.new_counsellor}"


class Interaction(models.Model):
    """Past call/visit/message log and parent/student feedback."""

    class Channel(models.TextChoices):
        CALL = "CALL", "Phone Call"
        WALK_IN = "WALK_IN", "Walk-in"
        WHATSAPP = "WHATSAPP", "WhatsApp"
        EMAIL = "EMAIL", "Email"
        OTHER = "OTHER", "Other"

    enquiry = models.ForeignKey(
        Enquiry,
        on_delete=models.CASCADE,
        related_name="interactions",
    )
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="recorded_interactions",
    )
    channel = models.CharField(max_length=20, choices=Channel.choices, default=Channel.CALL)
    notes = models.TextField()
    customer_feedback = models.TextField(blank=True)
    interacted_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-interacted_at"]

    def __str__(self):
        return f"{self.enquiry.enquiry_code} ({self.get_channel_display()})"


class FollowUp(models.Model):
    """Scheduled follow-up task linked to an enquiry."""

    class Mode(models.TextChoices):
        CALL = "CALL", "Phone Call"
        WALK_IN = "WALK_IN", "Walk-in"
        WHATSAPP = "WHATSAPP", "WhatsApp"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        COMPLETED = "COMPLETED", "Completed"
        MISSED = "MISSED", "Missed"
        CANCELLED = "CANCELLED", "Cancelled"

    enquiry = models.ForeignKey(
        Enquiry,
        on_delete=models.CASCADE,
        related_name="follow_ups",
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="follow_ups",
        db_index=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_follow_ups",
    )
    scheduled_for = models.DateTimeField(db_index=True)
    mode = models.CharField(max_length=20, choices=Mode.choices, default=Mode.CALL)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    purpose = models.CharField(max_length=255, blank=True)
    outcome_notes = models.TextField(blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["scheduled_for"]

    @property
    def is_overdue(self):
        return self.status == self.Status.PENDING and self.scheduled_for < timezone.now()

    def __str__(self):
        return f"{self.enquiry.enquiry_code} follow-up ({self.get_status_display()})"
