from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone

from apps.courses.models import Course
from apps.enquiries.models import Enquiry


def generate_next_code(model_cls, field_name, prefix):
    """Generate sequential readable references such as ADM-2026-0001 inside a transaction."""
    year = timezone.localdate().year
    full_prefix = f"{prefix}-{year}-"
    existing = (
        model_cls.objects.filter(**{f"{field_name}__startswith": full_prefix})
        .order_by(f"-{field_name}")
        .values_list(field_name, flat=True)
        .first()
    )
    next_num = 1
    if existing:
        try:
            next_num = int(existing.rsplit("-", 1)[-1]) + 1
        except (ValueError, IndexError):
            next_num = model_cls.objects.filter(**{f"{field_name}__startswith": full_prefix}).count() + 1
    return f"{full_prefix}{next_num:04d}"


class Admission(models.Model):
    """Confirmed admission linked 1-to-1 with its source enquiry, snapshotting course fee."""

    admission_ref = models.CharField(max_length=25, unique=True)
    enquiry = models.OneToOneField(
        Enquiry,
        on_delete=models.PROTECT,
        related_name="admission",
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        related_name="admissions",
    )
    agreed_fee = models.DecimalField(max_digits=10, decimal_places=2)
    admission_date = models.DateField(default=timezone.localdate, db_index=True)
    converted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="converted_admissions",
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(agreed_fee__gt=0),
                name="admission_agreed_fee_gt_0",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.admission_ref:
            self.admission_ref = generate_next_code(Admission, "admission_ref", "ADM")
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.admission_ref} - {self.enquiry.student_name}"


class Payment(models.Model):
    """Immutable manual payment record against a confirmed admission."""

    class Method(models.TextChoices):
        CASH = "CASH", "Cash"
        UPI = "UPI", "UPI"
        BANK_TRANSFER = "BANK_TRANSFER", "Bank Transfer"
        CARD = "CARD", "Card"

    receipt_no = models.CharField(max_length=25, unique=True)
    admission = models.ForeignKey(
        Admission,
        on_delete=models.PROTECT,
        related_name="payments",
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField(default=timezone.localdate, db_index=True)
    method = models.CharField(max_length=20, choices=Method.choices, default=Method.UPI)
    transaction_ref = models.CharField(max_length=100, blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="recorded_payments",
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-payment_date", "-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="payment_amount_gt_0",
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.receipt_no:
            self.receipt_no = generate_next_code(Payment, "receipt_no", "RCP")
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.receipt_no} - {self.amount}"
