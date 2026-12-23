from django.db import models
from django.db.models import Q


class Course(models.Model):
    """Coaching institute course catalog managed by Admin."""

    name = models.CharField(max_length=120, unique=True)
    code = models.CharField(max_length=20, unique=True, null=True, blank=True)
    description = models.TextField(blank=True)
    duration_months = models.PositiveSmallIntegerField()
    fee = models.DecimalField(max_digits=10, decimal_places=2)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.CheckConstraint(
                condition=Q(duration_months__gt=0),
                name="course_duration_months_gt_0",
            ),
            models.CheckConstraint(
                condition=Q(fee__gt=0),
                name="course_fee_gt_0",
            ),
        ]

    def __str__(self):
        return f"{self.name} ({self.code})" if self.code else self.name
