from decimal import Decimal
from django.db.models import Count, DecimalField, F, Q, Sum, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import (
    IsAccounts,
    IsAdmin,
    IsAdmissionManager,
    IsCounsellor,
    IsDirector,
)
from apps.admissions.models import Admission, Payment
from apps.admissions.serializers import PaymentSerializer
from apps.courses.models import Course
from apps.enquiries.models import Enquiry, FollowUp
from apps.enquiries.serializers import FollowUpSerializer
from apps.enquiries.views import annotate_unattended_qs


def _financial_summary():
    zero = Value(Decimal("0.00"))
    money = DecimalField(max_digits=12, decimal_places=2)
    confirmed_value = Admission.objects.aggregate(
        total=Coalesce(Sum("agreed_fee"), zero, output_field=money)
    )["total"]
    collected = Payment.objects.aggregate(
        total=Coalesce(Sum("amount"), zero, output_field=money)
    )["total"]
    outstanding = max(confirmed_value - collected, Decimal("0.00"))
    return {
        "confirmed_admission_value": f"{confirmed_value:.2f}",
        "total_collected_payments": f"{collected:.2f}",
        "outstanding_fees": f"{outstanding:.2f}",
    }


def _status_breakdown(qs):
    counts = dict(qs.values_list("status").annotate(c=Count("id")))
    return [
        {"status": value, "label": label, "count": counts.get(value, 0)}
        for value, label in Enquiry.Status.choices
    ]


def _source_breakdown(qs):
    counts = dict(qs.values_list("source").annotate(c=Count("id")))
    return [
        {"source": value, "label": label, "count": counts.get(value, 0)}
        for value, label in Enquiry.Source.choices
    ]


def _counsellor_metrics():
    now = timezone.now()
    counsellors = User.objects.filter(role=User.Role.COUNSELLOR).order_by("first_name", "username")
    unattended_ids = set(annotate_unattended_qs(Enquiry.objects.all()).values_list("id", flat=True))
    results = []
    for c in counsellors:
        enq_qs = Enquiry.objects.filter(assigned_counsellor=c)
        total = enq_qs.count()
        confirmed = enq_qs.filter(status=Enquiry.Status.ADMISSION_CONFIRMED).count()
        open_count = enq_qs.exclude(status__in=Enquiry.CLOSED_STATUSES).count()
        pending_fu = FollowUp.objects.filter(assigned_to=c, status=FollowUp.Status.PENDING).count()
        overdue_fu = FollowUp.objects.filter(
            assigned_to=c, status=FollowUp.Status.PENDING, scheduled_for__lt=now
        ).count()
        unattended = enq_qs.filter(id__in=unattended_ids).count()
        conv_rate = round((confirmed / total) * 100, 1) if total else 0.0
        results.append(
            {
                "id": c.id,
                "username": c.username,
                "full_name": c.full_name,
                "is_active": c.is_active,
                "total_enquiries": total,
                "open_enquiries": open_count,
                "confirmed_admissions": confirmed,
                "conversion_rate": conv_rate,
                "pending_follow_ups": pending_fu,
                "overdue_follow_ups": overdue_fu,
                "unattended_enquiries": unattended,
            }
        )
    return results


class DirectorDashboardView(APIView):
    permission_classes = [IsDirector]

    def get(self, request):
        now = timezone.now()
        enq_qs = Enquiry.objects.all()
        total_enquiries = enq_qs.count()
        confirmed_admissions = Admission.objects.count()
        conversion_rate = round((confirmed_admissions / total_enquiries) * 100, 1) if total_enquiries else 0.0
        data = {
            "total_enquiries": total_enquiries,
            "confirmed_admissions": confirmed_admissions,
            "conversion_rate": conversion_rate,
            "pending_follow_ups": FollowUp.objects.filter(status=FollowUp.Status.PENDING).count(),
            "overdue_follow_ups": FollowUp.objects.filter(
                status=FollowUp.Status.PENDING, scheduled_for__lt=now
            ).count(),
            "unattended_enquiries": annotate_unattended_qs(enq_qs).count(),
            **_financial_summary(),
            "status_breakdown": _status_breakdown(enq_qs),
            "source_breakdown": _source_breakdown(enq_qs),
            "counsellor_performance": _counsellor_metrics(),
        }
        return Response(data)


class AdminDashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        role_counts = dict(User.objects.values_list("role").annotate(c=Count("id")))
        return Response(
            {
                "total_users": User.objects.count(),
                "active_users": User.objects.filter(is_active=True).count(),
                "role_counts": [
                    {"role": value, "label": label, "count": role_counts.get(value, 0)}
                    for value, label in User.Role.choices
                ],
                "total_courses": Course.objects.count(),
                "active_courses": Course.objects.filter(is_active=True).count(),
                "total_enquiries": Enquiry.objects.count(),
                "unassigned_enquiries": Enquiry.objects.filter(assigned_counsellor__isnull=True).count(),
                "confirmed_admissions": Admission.objects.count(),
                "unattended_enquiries": annotate_unattended_qs(Enquiry.objects.all()).count(),
            }
        )


class ManagerDashboardView(APIView):
    permission_classes = [IsAdmissionManager]

    def get(self, request):
        now = timezone.now()
        enq_qs = Enquiry.objects.all()
        total = enq_qs.count()
        confirmed = Admission.objects.count()
        return Response(
            {
                "team_enquiries": total,
                "unassigned_enquiries": enq_qs.filter(assigned_counsellor__isnull=True).count(),
                "unattended_enquiries": annotate_unattended_qs(enq_qs).count(),
                "pending_follow_ups": FollowUp.objects.filter(status=FollowUp.Status.PENDING).count(),
                "overdue_follow_ups": FollowUp.objects.filter(
                    status=FollowUp.Status.PENDING, scheduled_for__lt=now
                ).count(),
                "confirmed_admissions": confirmed,
                "conversion_rate": round((confirmed / total) * 100, 1) if total else 0.0,
                "status_breakdown": _status_breakdown(enq_qs),
                "counsellor_workload": _counsellor_metrics(),
            }
        )


class CounsellorDashboardView(APIView):
    permission_classes = [IsCounsellor]

    def get(self, request):
        user = request.user
        now = timezone.now()
        enq_qs = Enquiry.objects.filter(assigned_counsellor=user)
        fu_base = FollowUp.objects.select_related(
            "enquiry", "enquiry__course", "assigned_to", "created_by"
        ).filter(assigned_to=user, status=FollowUp.Status.PENDING)
        overdue_qs = fu_base.filter(scheduled_for__lt=now)
        upcoming_qs = fu_base.filter(scheduled_for__gte=now)
        return Response(
            {
                "my_assigned": enq_qs.count(),
                "my_new": enq_qs.filter(status=Enquiry.Status.NEW).count(),
                "my_interested": enq_qs.filter(status=Enquiry.Status.INTERESTED).count(),
                "my_confirmed": enq_qs.filter(status=Enquiry.Status.ADMISSION_CONFIRMED).count(),
                "overdue_follow_ups_count": overdue_qs.count(),
                "upcoming_follow_ups_count": upcoming_qs.count(),
                "overdue_follow_ups": FollowUpSerializer(overdue_qs[:8], many=True).data,
                "upcoming_follow_ups": FollowUpSerializer(upcoming_qs[:8], many=True).data,
            }
        )


class AccountsDashboardView(APIView):
    permission_classes = [IsAccounts]

    def get(self, request):
        zero = Value(Decimal("0.00"))
        money = DecimalField(max_digits=12, decimal_places=2)
        adm_qs = Admission.objects.annotate(
            paid=Coalesce(Sum("payments__amount"), zero, output_field=money)
        )
        unpaid_count = adm_qs.filter(paid=Decimal("0.00")).count()
        paid_count = adm_qs.filter(paid__gte=F("agreed_fee")).count()
        partial_count = adm_qs.filter(paid__gt=Decimal("0.00"), paid__lt=F("agreed_fee")).count()
        recent_payments = Payment.objects.select_related(
            "admission", "admission__enquiry", "admission__course", "recorded_by"
        )[:8]
        return Response(
            {
                "confirmed_admissions_count": adm_qs.count(),
                "unpaid_count": unpaid_count,
                "partial_count": partial_count,
                "paid_count": paid_count,
                **_financial_summary(),
                "recent_payments": PaymentSerializer(recent_payments, many=True).data,
            }
        )
