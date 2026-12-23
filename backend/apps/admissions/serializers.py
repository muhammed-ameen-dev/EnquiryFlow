from decimal import Decimal
from django.db.models import Sum
from rest_framework import serializers

from apps.admissions.models import Admission, Payment


class PaymentSerializer(serializers.ModelSerializer):
    admission_ref = serializers.CharField(source="admission.admission_ref", read_only=True)
    student_name = serializers.CharField(source="admission.enquiry.student_name", read_only=True)
    course_name = serializers.CharField(source="admission.course.name", read_only=True)
    method_display = serializers.CharField(source="get_method_display", read_only=True)
    recorded_by_name = serializers.CharField(source="recorded_by.full_name", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "receipt_no",
            "admission",
            "admission_ref",
            "student_name",
            "course_name",
            "amount",
            "payment_date",
            "method",
            "method_display",
            "transaction_ref",
            "recorded_by",
            "recorded_by_name",
            "notes",
            "created_at",
        ]
        read_only_fields = ["id", "receipt_no", "admission", "recorded_by", "created_at"]

    def validate_amount(self, value):
        if value <= Decimal("0"):
            raise serializers.ValidationError("Payment amount must be greater than 0.")
        return value


class AdmissionSerializer(serializers.ModelSerializer):
    enquiry_code = serializers.CharField(source="enquiry.enquiry_code", read_only=True)
    student_name = serializers.CharField(source="enquiry.student_name", read_only=True)
    parent_name = serializers.CharField(source="enquiry.parent_name", read_only=True)
    phone = serializers.CharField(source="enquiry.phone", read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True)
    counsellor_name = serializers.SerializerMethodField()
    converted_by_name = serializers.CharField(source="converted_by.full_name", read_only=True)
    total_paid = serializers.SerializerMethodField()
    outstanding_balance = serializers.SerializerMethodField()
    payment_status = serializers.SerializerMethodField()
    payments = PaymentSerializer(many=True, read_only=True)

    class Meta:
        model = Admission
        fields = [
            "id",
            "admission_ref",
            "enquiry",
            "enquiry_code",
            "student_name",
            "parent_name",
            "phone",
            "course",
            "course_name",
            "counsellor_name",
            "agreed_fee",
            "total_paid",
            "outstanding_balance",
            "payment_status",
            "admission_date",
            "converted_by",
            "converted_by_name",
            "notes",
            "payments",
            "created_at",
        ]
        read_only_fields = fields

    def get_counsellor_name(self, obj):
        c = obj.enquiry.assigned_counsellor
        return c.full_name if c else "Unassigned"

    def _compute_paid(self, obj):
        if hasattr(obj, "annotated_paid") and obj.annotated_paid is not None:
            return obj.annotated_paid
        return obj.payments.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")

    def get_total_paid(self, obj):
        return f"{self._compute_paid(obj):.2f}"

    def get_outstanding_balance(self, obj):
        bal = max(obj.agreed_fee - self._compute_paid(obj), Decimal("0.00"))
        return f"{bal:.2f}"

    def get_payment_status(self, obj):
        paid = self._compute_paid(obj)
        if paid <= Decimal("0.00"):
            return "UNPAID"
        if paid >= obj.agreed_fee:
            return "PAID"
        return "PARTIAL"
