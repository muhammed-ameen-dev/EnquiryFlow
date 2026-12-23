from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.admissions.views import AdmissionViewSet, PaymentViewSet

router = DefaultRouter()
router.register("admissions", AdmissionViewSet, basename="admission")
router.register("payments", PaymentViewSet, basename="payment")

urlpatterns = [path("", include(router.urls))]
