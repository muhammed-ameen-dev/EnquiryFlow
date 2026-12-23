from django.contrib import admin

from apps.enquiries.models import Enquiry, EnquiryAssignment, FollowUp, Interaction


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ("enquiry_code", "student_name", "phone", "course", "source", "assigned_counsellor", "status")
    list_filter = ("status", "source", "course")
    search_fields = ("student_name", "parent_name", "phone")


@admin.register(EnquiryAssignment)
class EnquiryAssignmentAdmin(admin.ModelAdmin):
    list_display = ("enquiry", "previous_counsellor", "new_counsellor", "assigned_by", "assigned_at")


@admin.register(Interaction)
class InteractionAdmin(admin.ModelAdmin):
    list_display = ("enquiry", "channel", "recorded_by", "interacted_at")


@admin.register(FollowUp)
class FollowUpAdmin(admin.ModelAdmin):
    list_display = ("enquiry", "assigned_to", "scheduled_for", "mode", "status")
    list_filter = ("status", "mode")
