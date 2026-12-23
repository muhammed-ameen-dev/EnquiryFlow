from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.enquiries.views import EnquiryViewSet, FollowUpViewSet

router = DefaultRouter()
router.register("enquiries", EnquiryViewSet, basename="enquiry")
router.register("follow-ups", FollowUpViewSet, basename="follow-up")

urlpatterns = [path("", include(router.urls))]
