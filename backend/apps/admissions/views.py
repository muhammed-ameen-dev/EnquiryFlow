from decimal import Decimal
from django.db import transaction
from django.db.models import DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.models import User
from apps.accounts.permissions import (
    AdmissionReadPermission,
    IsAccounts,
    IsAccountsOrDirectorReadOnly,
)
from apps.admissions.models import Admission, Payment
from apps.admissions.serializers import AdmissionSerializer, PaymentSerializer


class AdmissionViewSet(viewsets.ReadOnlyModelViewSet):
    """Confirmed admissions with live balance annotations; Accounts records payments."""

    serializer_class = AdmissionSerializer
    permission_classes = [AdmissionReadPermission]

    def get_queryset(self):
        user = self.request.user
        qs = (
            Admission.objects.select_related(
                "enquiry", "enquiry__assigned_counsellor", "course", "converted_by"
            )
            .prefetch_related("payments", "payments__recorded_by")
            .annotate(
                annotated_paid=Coalesce(
                    Sum("payments__amount"),
                    Value(Decimal("0.00")),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                )
            )
        )
        if user.role == User.Role.COUNSELLOR:
            qs = qs.filter(enquiry__assigned_counsellor=user)

        params = self.request.query_params
        if params.get("search"):
            s = params["search"].strip()
            qs = qs.filter(
                Q(admission_ref__icontains=s)
                | Q(enquiry__student_name__icontains=s)
                | Q(enquiry__phone__icontains=s)
                | Q(course__name__icontains=s)
            )
        payment_status = params.get("payment_status")
        if payment_status == "UNPAID":
            qs = qs.filter(annotated_paid=Decimal("0.00"))
        elif payment_status == "PARTIAL":
            qs = qs.filter(annotated_paid__gt=Decimal("0.00"))
            # Filter exact partial via remaining check in Python if needed, or F expression
            from django.db.models import F

            qs = qs.filter(annotated_paid__lt=F("agreed_fee"))
        elif payment_status == "PAID":
            from django.db.models import F

            qs = qs.filter(annotated_paid__gte=F("agreed_fee"))
        return qs

    @action(detail=True, methods=["post"], url_path="payments", permission_classes=[IsAccounts])
    def record_payment(self, request, pk=None):
        serializer = PaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        amount = serializer.validated_data["amount"]

        with transaction.atomic():
            admission = Admission.objects.select_for_update().get(pk=self.get_object().pk)
            current_paid = (
                admission.payments.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
            )
            remaining = admission.agreed_fee - current_paid
            if remaining <= Decimal("0.00"):
                return Response(
                    {"detail": "This admission is already fully paid."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if amount > remaining:
                return Response(
                    {
                        "detail": (
                            f"Payment amount ({amount:.2f}) exceeds the outstanding balance "
                            f"({remaining:.2f})."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            payment = serializer.save(admission=admission, recorded_by=request.user)

        refreshed = self.get_queryset().get(pk=admission.pk)
        return Response(
            {
                "payment": PaymentSerializer(payment).data,
                "admission": AdmissionSerializer(refreshed).data,
            },
            status=status.HTTP_201_CREATED,
        )


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """Immutable payment ledger visible to Accounts Staff and Director (read-only)."""

    serializer_class = PaymentSerializer
    permission_classes = [IsAccountsOrDirectorReadOnly]

    def get_queryset(self):
        qs = Payment.objects.select_related(
            "admission", "admission__enquiry", "admission__course", "recorded_by"
        )
        params = self.request.query_params
        if params.get("method"):
            qs = qs.filter(method=params["method"])
        if params.get("date_from"):
            qs = qs.filter(payment_date__gte=params["date_from"])
        if params.get("date_to"):
            qs = qs.filter(payment_date__lte=params["date_to"])
        if params.get("search"):
            s = params["search"].strip()
            qs = qs.filter(
                Q(receipt_no__icontains=s)
                | Q(admission__admission_ref__icontains=s)
                | Q(admission__enquiry__student_name__icontains=s)
                | Q(transaction_ref__icontains=s)
            )
        return qs
