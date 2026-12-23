from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user model with a validated TextChoices role for the 5 CRM roles."""

    class Role(models.TextChoices):
        DIRECTOR = "DIRECTOR", "Director"
        ADMIN = "ADMIN", "Admin"
        ADMISSION_MANAGER = "ADMISSION_MANAGER", "Admission Manager"
        COUNSELLOR = "COUNSELLOR", "Admission Counsellor"
        ACCOUNTS = "ACCOUNTS", "Accounts Staff"

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=25,
        choices=Role.choices,
        default=Role.COUNSELLOR,
        db_index=True,
    )
    phone = models.CharField(max_length=20, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    REQUIRED_FIELDS = ["email"]

    class Meta:
        ordering = ["first_name", "last_name", "username"]

    @property
    def full_name(self):
        name = f"{self.first_name} {self.last_name}".strip()
        return name or self.username

    def __str__(self):
        return f"{self.full_name} ({self.get_role_display()})"
