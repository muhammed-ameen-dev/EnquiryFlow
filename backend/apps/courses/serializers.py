from decimal import Decimal
from rest_framework import serializers

from apps.courses.models import Course


class CourseSerializer(serializers.ModelSerializer):
    enquiry_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Course
        fields = [
            "id",
            "name",
            "code",
            "description",
            "duration_months",
            "fee",
            "is_active",
            "enquiry_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "enquiry_count", "created_at", "updated_at"]

    def validate_name(self, value):
        name = value.strip()
        qs = Course.objects.filter(name__iexact=name)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A course with this name already exists.")
        return name

    def validate_code(self, value):
        if value is None:
            return None
        code = value.strip().upper()
        if not code:
            return None
        qs = Course.objects.filter(code__iexact=code)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A course with this code already exists.")
        return code

    def validate_duration_months(self, value):
        if value <= 0:
            raise serializers.ValidationError("Duration must be greater than 0 months.")
        return value

    def validate_fee(self, value):
        if value <= Decimal("0"):
            raise serializers.ValidationError("Course fee must be greater than 0.")
        return value
