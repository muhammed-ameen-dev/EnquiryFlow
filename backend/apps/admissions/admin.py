from django.contrib import admin

from apps.admissions.models import Admission, Payment


@admin.register(Admission)
class AdmissionAdmin(admin.ModelAdmin):
    list_display = ("admission_ref", "enquiry", "course", "agreed_fee", "admission_date", "converted_by")
    search_fields = ("admission_ref", "enquiry__student_name")


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("receipt_no", "admission", "amount", "method", "payment_date", "recorded_by")
    list_filter = ("method",)
    search_fields = ("receipt_no", "admission__admission_ref", "transaction_ref")
