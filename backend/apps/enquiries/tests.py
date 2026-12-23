from decimal import Decimal
from datetime import timedelta
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.admissions.models import Admission, Payment
from apps.courses.models import Course
from apps.enquiries.models import Enquiry, FollowUp


class EnquiryFlowAPITests(APITestCase):
    """End-to-end automated tests for RBAC, business rules, payments & dashboards."""

    def setUp(self):
        self.pw = "TestPass@123"
        self.director = self._make_user("director", User.Role.DIRECTOR)
        self.admin = self._make_user("admin", User.Role.ADMIN)
        self.manager = self._make_user("manager", User.Role.ADMISSION_MANAGER)
        self.c1 = self._make_user("counsellor1", User.Role.COUNSELLOR)
        self.c2 = self._make_user("counsellor2", User.Role.COUNSELLOR)
        self.accounts = self._make_user("accounts", User.Role.ACCOUNTS)

        self.course = Course.objects.create(
            name="NEET 2-Year",
            code="NEET",
            duration_months=24,
            fee=Decimal("100000.00"),
            is_active=True,
        )
        self.inactive_course = Course.objects.create(
            name="Old Batch",
            code="OLD",
            duration_months=6,
            fee=Decimal("15000.00"),
            is_active=False,
        )

    def _make_user(self, username, role):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password=self.pw,
            first_name=username.title(),
            role=role,
        )
        return user

    def _login(self, username):
        resp = self.client.post("/api/auth/login/", {"username": username, "password": self.pw})
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {resp.data['token']}")
        return resp.data["token"]

    def test_auth_logout_and_deactivation_revoke_token(self):
        token = self._login("counsellor1")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 200)

        # Logout deletes server token immediately.
        self.assertEqual(self.client.post("/api/auth/logout/").status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

        # Re-login then Admin deactivates user -> token immediately invalid.
        c1_token = self._login("counsellor1")
        self._login("admin")
        resp = self.client.post(f"/api/users/{self.c1.id}/toggle-active/")
        self.assertEqual(resp.status_code, 200)
        self.assertFalse(resp.data["user"]["is_active"])

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {c1_token}")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 401)

    def test_unauthenticated_access_blocked(self):
        self.assertEqual(self.client.get("/api/enquiries/").status_code, 401)
        self.assertEqual(self.client.get("/api/courses/").status_code, 401)
        self.assertEqual(self.client.get("/api/dashboard/director/").status_code, 401)

    def test_course_permissions_and_safe_delete(self):
        # Non-admin cannot create courses
        self._login("manager")
        resp = self.client.post(
            "/api/courses/",
            {"name": "JEE", "duration_months": 12, "fee": "50000.00"},
        )
        self.assertEqual(resp.status_code, 403)

        # Admin can create and delete unreferenced course
        self._login("admin")
        resp = self.client.post(
            "/api/courses/",
            {"name": "JEE", "code": "jee1", "duration_months": 12, "fee": "50000.00"},
        )
        self.assertEqual(resp.status_code, 201)
        new_id = resp.data["id"]
        self.assertEqual(resp.data["code"], "JEE1")
        self.assertEqual(self.client.delete(f"/api/courses/{new_id}/").status_code, 204)

        # Referenced course cannot be deleted (409 Conflict)
        Enquiry.objects.create(
            student_name="Test",
            phone="9876543210",
            course=self.course,
            source=Enquiry.Source.WALK_IN,
            created_by=self.admin,
        )
        self.assertEqual(self.client.delete(f"/api/courses/{self.course.id}/").status_code, 409)

    def test_auto_assignment_and_counsellor_isolation(self):
        # Counsellor creation auto-assigns to self
        self._login("counsellor1")
        r1 = self.client.post(
            "/api/enquiries/",
            {
                "student_name": "Student One",
                "phone": "9847000001",
                "course": self.course.id,
                "source": Enquiry.Source.WALK_IN,
            },
        )
        self.assertEqual(r1.status_code, 201)
        enq1_id = r1.data["id"]
        self.assertEqual(r1.data["assigned_counsellor"], self.c1.id)

        # Admin creation starts unassigned
        self._login("admin")
        r2 = self.client.post(
            "/api/enquiries/",
            {
                "student_name": "Student Two",
                "phone": "9847000002",
                "course": self.course.id,
                "source": Enquiry.Source.PHONE,
            },
        )
        self.assertEqual(r2.status_code, 201)
        self.assertIsNone(r2.data["assigned_counsellor"])

        # Counsellor 2 cannot see or access Counsellor 1's enquiry (404 via queryset scoping)
        self._login("counsellor2")
        self.assertEqual(self.client.get("/api/enquiries/").data, [])
        self.assertEqual(self.client.get(f"/api/enquiries/{enq1_id}/").status_code, 404)
        self.assertEqual(self.client.patch(f"/api/enquiries/{enq1_id}/", {"remarks": "hack"}).status_code, 404)

    def test_duplicate_warning_and_override(self):
        self._login("counsellor1")
        payload = {
            "student_name": "Arun",
            "phone": "+91 98470-12345",
            "course": self.course.id,
            "source": Enquiry.Source.PHONE,
        }
        self.assertEqual(self.client.post("/api/enquiries/", payload).status_code, 201)

        # Same digits trigger 409 POSSIBLE_DUPLICATE warning
        dup_resp = self.client.post(
            "/api/enquiries/",
            {**payload, "phone": "9847012345", "student_name": "Arun Repeat"},
        )
        self.assertEqual(dup_resp.status_code, 409)
        self.assertEqual(dup_resp.data["code"], "POSSIBLE_DUPLICATE")
        self.assertEqual(len(dup_resp.data["matches"]), 1)

        # Explicit override succeeds
        ok_resp = self.client.post(
            "/api/enquiries/",
            {**payload, "phone": "9847012345", "confirm_duplicate": True},
        )
        self.assertEqual(ok_resp.status_code, 201)

    def test_reassignment_moves_pending_followups_only_and_logs_history(self):
        self._login("manager")
        create_resp = self.client.post(
            "/api/enquiries/",
            {
                "student_name": "Maya",
                "phone": "9847999001",
                "course": self.course.id,
                "source": Enquiry.Source.WALK_IN,
            },
        )
        enq_id = create_resp.data["id"]

        # Assign to c1
        self.assertEqual(
            self.client.post(f"/api/enquiries/{enq_id}/assign/", {"counsellor_id": self.c1.id}).status_code,
            200,
        )
        # Create one pending + one completed follow-up
        pending_fu = FollowUp.objects.create(
            enquiry_id=enq_id,
            assigned_to=self.c1,
            created_by=self.c1,
            scheduled_for=timezone.now() + timedelta(days=1),
            mode=FollowUp.Mode.CALL,
            status=FollowUp.Status.PENDING,
        )
        done_fu = FollowUp.objects.create(
            enquiry_id=enq_id,
            assigned_to=self.c1,
            created_by=self.c1,
            scheduled_for=timezone.now() - timedelta(days=1),
            mode=FollowUp.Mode.CALL,
            status=FollowUp.Status.COMPLETED,
            completed_at=timezone.now(),
        )

        # Counsellor cannot reassign
        self._login("counsellor1")
        self.assertEqual(
            self.client.post(f"/api/enquiries/{enq_id}/assign/", {"counsellor_id": self.c2.id}).status_code,
            403,
        )

        # Admin reassigns to c2 -> pending moves, completed stays credited to c1
        self._login("admin")
        reassign = self.client.post(
            f"/api/enquiries/{enq_id}/assign/",
            {"counsellor_id": self.c2.id, "reason": "Coverage"},
        )
        self.assertEqual(reassign.status_code, 200)
        pending_fu.refresh_from_db()
        done_fu.refresh_from_db()
        self.assertEqual(pending_fu.assigned_to_id, self.c2.id)
        self.assertEqual(done_fu.assigned_to_id, self.c1.id)
        self.assertEqual(len(reassign.data["assignments"]), 2)

    def test_full_enquiry_to_admission_payment_and_director_math(self):
        # 1. Manager creates enquiry & assigns to c1
        self._login("manager")
        enq = self.client.post(
            "/api/enquiries/",
            {
                "student_name": "Kiran",
                "phone": "9847888001",
                "course": self.course.id,
                "source": Enquiry.Source.WALK_IN,
            },
        ).data
        self.client.post(f"/api/enquiries/{enq['id']}/assign/", {"counsellor_id": self.c1.id})

        # 2. Counsellor logs interaction -> auto-advances to CONTACTED
        self._login("counsellor1")
        self.assertEqual(
            self.client.post(
                f"/api/enquiries/{enq['id']}/interactions/",
                {
                    "channel": "CALL",
                    "notes": "Explained batch timings",
                    "customer_feedback": "Good",
                    "next_follow_up_at": (timezone.now() + timedelta(days=1)).isoformat(),
                },
            ).status_code,
            201,
        )
        # Cannot convert while CONTACTED (must be INTERESTED)
        self.assertEqual(self.client.post(f"/api/enquiries/{enq['id']}/convert/").status_code, 400)
        # Cannot bypass /convert/ via PATCH status=ADMISSION_CONFIRMED
        self.assertEqual(
            self.client.patch(f"/api/enquiries/{enq['id']}/", {"status": "ADMISSION_CONFIRMED"}).status_code,
            400,
        )

        # 3. Update to INTERESTED then convert -> snapshots fee & cancels pending follow-up
        self.assertEqual(
            self.client.patch(f"/api/enquiries/{enq['id']}/", {"status": "INTERESTED"}).status_code,
            200,
        )
        conv = self.client.post(f"/api/enquiries/{enq['id']}/convert/")
        self.assertEqual(conv.status_code, 201)
        adm_id = conv.data["admission"]["id"]
        self.assertEqual(conv.data["admission"]["agreed_fee"], "100000.00")
        self.assertEqual(
            FollowUp.objects.filter(enquiry_id=enq["id"], status=FollowUp.Status.PENDING).count(),
            0,
        )
        # Duplicate conversion blocked (409)
        self.assertEqual(self.client.post(f"/api/enquiries/{enq['id']}/convert/").status_code, 409)

        # 4. Future course fee change does NOT mutate historical admission fee snapshot!
        self._login("admin")
        self.client.patch(f"/api/courses/{self.course.id}/", {"fee": "150000.00"})
        adm = Admission.objects.get(pk=adm_id)
        self.assertEqual(adm.agreed_fee, Decimal("100000.00"))

        # 5. Non-accounts cannot record payments
        self._login("director")
        self.assertEqual(
            self.client.post(f"/api/admissions/{adm_id}/payments/", {"amount": "1000.00", "method": "CASH"}).status_code,
            403,
        )
        # Director is strictly read-only on enquiries
        self.assertEqual(
            self.client.post("/api/enquiries/", {"student_name": "X", "phone": "9999999999", "course": self.course.id, "source": "PHONE"}).status_code,
            403,
        )

        # 6. Accounts records partial payment & rejects overpayment
        self._login("accounts")
        over = self.client.post(
            f"/api/admissions/{adm_id}/payments/",
            {"amount": "120000.00", "method": "UPI"},
        )
        self.assertEqual(over.status_code, 400)

        pay = self.client.post(
            f"/api/admissions/{adm_id}/payments/",
            {"amount": "40000.00", "method": "UPI", "transaction_ref": "UPI-TEST-1"},
        )
        self.assertEqual(pay.status_code, 201)
        self.assertEqual(pay.data["admission"]["payment_status"], "PARTIAL")
        self.assertEqual(pay.data["admission"]["outstanding_balance"], "60000.00")

        # 7. Director dashboard strictly separates Admission Value vs Collected vs Outstanding
        self._login("director")
        dash = self.client.get("/api/dashboard/director/")
        self.assertEqual(dash.status_code, 200)
        self.assertEqual(dash.data["confirmed_admission_value"], "100000.00")
        self.assertEqual(dash.data["total_collected_payments"], "40000.00")
        self.assertEqual(dash.data["outstanding_fees"], "60000.00")
        self.assertEqual(dash.data["conversion_rate"], 100.0)
