from datetime import timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.admissions.models import Admission, Payment
from apps.courses.models import Course
from apps.enquiries.models import Enquiry, EnquiryAssignment, FollowUp, Interaction


DEMO_PASSWORD = "Demo@123"


class Command(BaseCommand):
    help = "Seed EnquiryFlow with realistic, idempotent coaching institute demo data."

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()
        today = timezone.localdate()

        users_spec = [
            ("director", "director@enquiryflow.in", "Ramesh", "Menon", "9847001001", User.Role.DIRECTOR),
            ("admin", "admin@enquiryflow.in", "Priya", "Nair", "9847001002", User.Role.ADMIN),
            ("manager", "manager@enquiryflow.in", "Muhammad", "Ameen", "9847001003", User.Role.ADMISSION_MANAGER),
            ("counsellor1", "anjali@enquiryflow.in", "Anjali", "Thomas", "9847001011", User.Role.COUNSELLOR),
            ("counsellor2", "karthik@enquiryflow.in", "Karthik", "Raj", "9847001012", User.Role.COUNSELLOR),
            ("counsellor3", "sneha@enquiryflow.in", "Sneha", "Verma", "9847001013", User.Role.COUNSELLOR),
            ("counsellor4", "fahad@enquiryflow.in", "Fahad", "Ali", "9847001014", User.Role.COUNSELLOR),
            ("accounts", "accounts@enquiryflow.in", "Meera", "Pillai", "9847001005", User.Role.ACCOUNTS),
        ]

        users = {}
        for username, email, first, last, phone, role in users_spec:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "first_name": first,
                    "last_name": last,
                    "phone": phone,
                    "role": role,
                    "is_active": True,
                },
            )
            if created:
                user.set_password(DEMO_PASSWORD)
                user.save()
            users[username] = user

        admin = users["admin"]
        manager = users["manager"]
        accounts = users["accounts"]
        c1, c2, c3, c4 = (
            users["counsellor1"],
            users["counsellor2"],
            users["counsellor3"],
            users["counsellor4"],
        )

        courses_spec = [
            ("NEET 2-Year Integrated", "NEET-2Y", "Comprehensive medical entrance coaching with mock tests.", 24, Decimal("125000.00"), True),
            ("JEE Main + Advanced", "JEE-MA", "Engineering entrance batch covering Physics, Chemistry, and Maths.", 24, Decimal("135000.00"), True),
            ("Foundation Class 10", "FND-10", "Board exam + Olympiad foundation batch for Class 10 students.", 12, Decimal("48000.00"), True),
            ("Kerala PSC Degree Level", "PSC-DL", "Focused exam prep for Kerala PSC graduate-level posts.", 6, Decimal("18000.00"), True),
            ("Crash Course NEET", "NEET-CC", "Intensive 90-day revision and test series before NEET.", 3, Decimal("28000.00"), True),
            ("Spoken English & Aptitude", "ENG-APT", "Seasonal communication workshop (currently paused).", 3, Decimal("12000.00"), False),
        ]
        courses = {}
        for name, code, desc, duration, fee, active in courses_spec:
            course, _ = Course.objects.get_or_create(
                name=name,
                defaults={
                    "code": code,
                    "description": desc,
                    "duration_months": duration,
                    "fee": fee,
                    "is_active": active,
                },
            )
            courses[code] = course

        # Avoid duplicating enquiries if already seeded.
        if Enquiry.objects.exists():
            self.stdout.write(self.style.WARNING("Demo enquiries already exist — skipping enquiry seed."))
            self._print_summary()
            return

        def make_enquiry(
            student,
            parent,
            phone,
            email,
            course_code,
            source,
            days_ago,
            counsellor,
            creator,
            status,
            remarks="",
            age_hours=None,
        ):
            enq = Enquiry.objects.create(
                student_name=student,
                parent_name=parent,
                phone=phone,
                email=email,
                course=courses[course_code],
                source=source,
                enquiry_date=today - timedelta(days=days_ago),
                assigned_counsellor=counsellor,
                created_by=creator,
                status=status,
                remarks=remarks,
            )
            if age_hours is not None:
                Enquiry.objects.filter(pk=enq.pk).update(created_at=now - timedelta(hours=age_hours))
                enq.refresh_from_db()
            if counsellor:
                EnquiryAssignment.objects.create(
                    enquiry=enq,
                    previous_counsellor=None,
                    new_counsellor=counsellor,
                    assigned_by=creator if creator.role != User.Role.COUNSELLOR else counsellor,
                    reason="Initial assignment",
                )
            return enq

        # 6 ADMISSION_CONFIRMED enquiries -> 6 Admissions (2 PAID, 2 PARTIAL, 2 UNPAID)
        a_enq1 = make_enquiry("Aarav Krishna", "Suresh Krishna", "9847110001", "suresh.k@example.com", "NEET-2Y", Enquiry.Source.WALK_IN, 20, c1, manager, Enquiry.Status.ADMISSION_CONFIRMED, "Joined morning batch.")
        a_enq2 = make_enquiry("Diya Fathima", "Rashid K", "9847110002", "rashid.k@example.com", "JEE-MA", Enquiry.Source.PHONE, 18, c1, c1, Enquiry.Status.ADMISSION_CONFIRMED, "Referred by alumni.")
        a_enq3 = make_enquiry("Rohan Mathew", "Mathew Joseph", "9847110003", "mathew.j@example.com", "FND-10", Enquiry.Source.WALK_IN, 15, c2, admin, Enquiry.Status.ADMISSION_CONFIRMED, "Parent confirmed fee plan.")
        a_enq4 = make_enquiry("Neha Suresh", "Suresh Babu", "9847110004", "neha.s@example.com", "PSC-DL", Enquiry.Source.WEBSITE, 12, c2, manager, Enquiry.Status.ADMISSION_CONFIRMED, "Submitted documents.")
        a_enq5 = make_enquiry("Adithya Menon", "Deepa Menon", "9847110005", "deepa.m@example.com", "NEET-CC", Enquiry.Source.OTHER, 10, c3, c3, Enquiry.Status.ADMISSION_CONFIRMED, "Weekend mock test included.")
        a_enq6 = make_enquiry("Malavika Nair", "Gopakumar Nair", "9847110006", "gopa.n@example.com", "FND-10", Enquiry.Source.PHONE, 6, c4, manager, Enquiry.Status.ADMISSION_CONFIRMED, "Awaiting first installment.")

        # Reassignment demo record on a_enq3
        EnquiryAssignment.objects.create(
            enquiry=a_enq3,
            previous_counsellor=c4,
            new_counsellor=c2,
            assigned_by=manager,
            reason="Balanced counsellor workload before parent visit",
        )

        # Create Admissions + Payments
        adm1 = Admission.objects.create(enquiry=a_enq1, course=a_enq1.course, agreed_fee=a_enq1.course.fee, admission_date=today - timedelta(days=14), converted_by=c1, notes="Confirmed after demo class.")
        adm2 = Admission.objects.create(enquiry=a_enq2, course=a_enq2.course, agreed_fee=a_enq2.course.fee, admission_date=today - timedelta(days=11), converted_by=c1)
        adm3 = Admission.objects.create(enquiry=a_enq3, course=a_enq3.course, agreed_fee=a_enq3.course.fee, admission_date=today - timedelta(days=9), converted_by=c2)
        adm4 = Admission.objects.create(enquiry=a_enq4, course=a_enq4.course, agreed_fee=a_enq4.course.fee, admission_date=today - timedelta(days=7), converted_by=c2)
        adm5 = Admission.objects.create(enquiry=a_enq5, course=a_enq5.course, agreed_fee=a_enq5.course.fee, admission_date=today - timedelta(days=5), converted_by=c3)
        Admission.objects.create(enquiry=a_enq6, course=a_enq6.course, agreed_fee=a_enq6.course.fee, admission_date=today - timedelta(days=2), converted_by=c4)

        # PAID (adm1, adm4)
        Payment.objects.create(admission=adm1, amount=Decimal("75000.00"), payment_date=today - timedelta(days=13), method=Payment.Method.BANK_TRANSFER, transaction_ref="NEFT-882101", recorded_by=accounts, notes="First installment")
        Payment.objects.create(admission=adm1, amount=Decimal("50000.00"), payment_date=today - timedelta(days=4), method=Payment.Method.UPI, transaction_ref="UPI-994321", recorded_by=accounts, notes="Final balance cleared")
        Payment.objects.create(admission=adm4, amount=Decimal("18000.00"), payment_date=today - timedelta(days=6), method=Payment.Method.CASH, recorded_by=accounts, notes="Full fee paid at office")
        # PARTIAL (adm2, adm3)
        Payment.objects.create(admission=adm2, amount=Decimal("60000.00"), payment_date=today - timedelta(days=10), method=Payment.Method.UPI, transaction_ref="UPI-512044", recorded_by=accounts, notes="Installment 1")
        Payment.objects.create(admission=adm3, amount=Decimal("20000.00"), payment_date=today - timedelta(days=8), method=Payment.Method.CARD, transaction_ref="POS-77120", recorded_by=accounts, notes="Installment 1")
        # UNPAID (adm5, adm6) -> leave zero payments to showcase UNPAID status clearly

        # 4 INTERESTED (ready for demo admission conversion!)
        int1 = make_enquiry("Sreelakshmi P", "Prakashan P", "9847220001", "sreelakshmi@example.com", "NEET-2Y", Enquiry.Source.WALK_IN, 6, c1, manager, Enquiry.Status.INTERESTED, "Very interested after campus tour.")
        int2 = make_enquiry("Vivek Menon", "Harish Menon", "9847220002", "vivek.m@example.com", "JEE-MA", Enquiry.Source.PHONE, 5, c2, c2, Enquiry.Status.INTERESTED, "Comparing scholarship & fee dates.")
        int3 = make_enquiry("Fathima Noora", "Abdul Rasheed", "9847220003", "", "FND-10", Enquiry.Source.WEBSITE, 4, c3, admin, Enquiry.Status.INTERESTED, "Asked for weekend timetable.")
        int4 = make_enquiry("Nikhil Das", "Mohan Das", "9847220004", "nikhil.d@example.com", "PSC-DL", Enquiry.Source.OTHER, 3, c4, manager, Enquiry.Status.INTERESTED, "Likely confirming next week.")

        # 4 FOLLOW_UP_REQUIRED
        fu1 = make_enquiry("Ananya Rajesh", "Rajesh Kumar", "9847330001", "", "NEET-CC", Enquiry.Source.PHONE, 5, c1, c1, Enquiry.Status.FOLLOW_UP_REQUIRED, "Parent wants callback after school meeting.")
        fu2 = make_enquiry("Gokul Krishnan", "Unnikrishnan", "9847330002", "", "JEE-MA", Enquiry.Source.WALK_IN, 4, c2, manager, Enquiry.Status.FOLLOW_UP_REQUIRED, "Needs hostel fee details.")
        fu3 = make_enquiry("Meghna Iyer", "Sundar Iyer", "9847330003", "meghna.i@example.com", "NEET-2Y", Enquiry.Source.WEBSITE, 4, c3, admin, Enquiry.Status.FOLLOW_UP_REQUIRED, "Reviewing batch timings.")
        fu4 = make_enquiry("Arjun Varma", "Ravindran Varma", "9847330004", "", "FND-10", Enquiry.Source.PHONE, 3, c4, manager, Enquiry.Status.FOLLOW_UP_REQUIRED, "Requested callback tomorrow.")

        # 3 CONTACTED
        ct1 = make_enquiry("Devika S", "Santhosh Kumar", "9847440001", "", "PSC-DL", Enquiry.Source.PHONE, 3, c1, manager, Enquiry.Status.CONTACTED, "Sent brochure via WhatsApp.")
        ct2 = make_enquiry("Harikrishnan M", "Madhavan M", "9847440002", "", "NEET-2Y", Enquiry.Source.WALK_IN, 2, c3, c3, Enquiry.Status.CONTACTED, "Discussed faculty credentials.")
        ct3 = make_enquiry("Aswin Jose", "Jose Kurian", "9847440003", "", "JEE-MA", Enquiry.Source.OTHER, 2, c4, admin, Enquiry.Status.CONTACTED, "Checking commute options.")

        # 2 NEW (assigned — 1 stale > 30h to show unattended alert!)
        make_enquiry("Keerthana R", "Raghavan R", "9847550001", "", "NEET-CC", Enquiry.Source.WALK_IN, 2, c2, manager, Enquiry.Status.NEW, "Walked in at reception.", age_hours=36)
        make_enquiry("Siddharth Nair", "Vijay Nair", "9847550002", "", "FND-10", Enquiry.Source.PHONE, 0, c3, c3, Enquiry.Status.NEW, "Just registered.")

        # 3 NEW (UNASSIGNED — created by Admin / Manager)
        make_enquiry("Aishwarya K", "Krishnadas K", "9847660001", "aishwarya.k@example.com", "NEET-2Y", Enquiry.Source.WEBSITE, 2, None, admin, Enquiry.Status.NEW, "Web enquiry awaiting assignment.", age_hours=30)
        make_enquiry("Pranav Mohan", "Mohanlal T", "9847660002", "", "JEE-MA", Enquiry.Source.PHONE, 1, None, manager, Enquiry.Status.NEW, "Called reception before lunch.", age_hours=26)
        make_enquiry("Riya Thomas", "Thomas George", "9847660003", "", "PSC-DL", Enquiry.Source.WALK_IN, 0, None, admin, Enquiry.Status.NEW, "Dropped in for fee pamphlet.")

        # 1 NOT_INTERESTED & 1 LOST
        make_enquiry("Vishnu Prasad", "Prasad K", "9847770001", "", "NEET-CC", Enquiry.Source.PHONE, 9, c4, manager, Enquiry.Status.NOT_INTERESTED, "Decided to take self-study route.")
        make_enquiry("Sandra Philip", "Philip Mathew", "9847770002", "", "JEE-MA", Enquiry.Source.WEBSITE, 14, c2, admin, Enquiry.Status.LOST, "Joined another institute in Kochi.")

        # Interactions
        interactions_data = [
            (a_enq1, c1, Interaction.Channel.WALK_IN, "Visited institute with parents; toured labs.", "Liked faculty track record."),
            (a_enq2, c1, Interaction.Channel.CALL, "Discussed scholarship criteria and hostel.", "Very positive."),
            (int1, c1, Interaction.Channel.WALK_IN, "Attended demo physics lecture.", "Student enjoyed teaching style."),
            (int2, c2, Interaction.Channel.CALL, "Explained 2-year fee schedule.", "Parent confirming by Friday."),
            (int3, c3, Interaction.Channel.WHATSAPP, "Shared weekend batch PDF.", "Looks feasible for student."),
            (int4, c4, Interaction.Channel.CALL, "Covered syllabus and exam calendar.", "Interested in joining."),
            (fu1, c1, Interaction.Channel.CALL, "Initial call answered by mother.", "Will call back after PTA."),
            (fu2, c2, Interaction.Channel.WALK_IN, "Asked about hostel & transport.", "Checking monthly budget."),
            (ct1, c1, Interaction.Channel.CALL, "Brief enquiry call completed.", "Asked for brochure."),
            (ct2, c3, Interaction.Channel.WALK_IN, "Discussed NEET preparation roadmap.", "Comparing two centres."),
            (ct3, c4, Interaction.Channel.CALL, "Shared location and timing details.", "Will discuss with family."),
        ]
        for enq, actor, channel, notes, feedback in interactions_data:
            Interaction.objects.create(
                enquiry=enq,
                recorded_by=actor,
                channel=channel,
                notes=notes,
                customer_feedback=feedback,
                interacted_at=now - timedelta(days=1),
            )

        # Follow-ups: mix of OVERDUE, TODAY (upcoming), UPCOMING, and COMPLETED
        # Overdue
        FollowUp.objects.create(enquiry=fu1, assigned_to=c1, created_by=c1, scheduled_for=now - timedelta(days=2), mode=FollowUp.Mode.CALL, status=FollowUp.Status.PENDING, purpose="Follow up after school meeting")
        FollowUp.objects.create(enquiry=fu2, assigned_to=c2, created_by=c2, scheduled_for=now - timedelta(hours=18), mode=FollowUp.Mode.CALL, status=FollowUp.Status.PENDING, purpose="Send hostel fee sheet")
        FollowUp.objects.create(enquiry=fu4, assigned_to=c4, created_by=manager, scheduled_for=now - timedelta(days=1), mode=FollowUp.Mode.CALL, status=FollowUp.Status.PENDING, purpose="Check decision on Foundation batch")
        # Upcoming (later today / tomorrow / next few days)
        FollowUp.objects.create(enquiry=int1, assigned_to=c1, created_by=c1, scheduled_for=now + timedelta(hours=2), mode=FollowUp.Mode.CALL, status=FollowUp.Status.PENDING, purpose="Confirm admission date")
        FollowUp.objects.create(enquiry=int2, assigned_to=c2, created_by=c2, scheduled_for=now + timedelta(days=1), mode=FollowUp.Mode.CALL, status=FollowUp.Status.PENDING, purpose="Finalize JEE batch enrollment")
        FollowUp.objects.create(enquiry=fu3, assigned_to=c3, created_by=c3, scheduled_for=now + timedelta(days=2), mode=FollowUp.Mode.WHATSAPP, status=FollowUp.Status.PENDING, purpose="Share NEET timetable update")
        FollowUp.objects.create(enquiry=int4, assigned_to=c4, created_by=c4, scheduled_for=now + timedelta(days=3), mode=FollowUp.Mode.WALK_IN, status=FollowUp.Status.PENDING, purpose="Office visit for admission form")
        # Completed history
        FollowUp.objects.create(enquiry=a_enq1, assigned_to=c1, created_by=c1, scheduled_for=now - timedelta(days=16), mode=FollowUp.Mode.CALL, status=FollowUp.Status.COMPLETED, purpose="Demo class feedback", outcome_notes="Confirmed admission.", completed_at=now - timedelta(days=15))
        FollowUp.objects.create(enquiry=a_enq3, assigned_to=c2, created_by=c2, scheduled_for=now - timedelta(days=11), mode=FollowUp.Mode.CALL, status=FollowUp.Status.COMPLETED, purpose="Fee discussion", outcome_notes="Parent agreed to pay in installments.", completed_at=now - timedelta(days=10))

        self.stdout.write(self.style.SUCCESS("Seed data created successfully!"))
        self._print_summary()

    def _print_summary(self):
        self.stdout.write(f"Users: {User.objects.count()} | Courses: {Course.objects.count()} | Enquiries: {Enquiry.objects.count()} | Admissions: {Admission.objects.count()} | Payments: {Payment.objects.count()}")
        self.stdout.write(f"Demo password for all seeded accounts: {DEMO_PASSWORD}")
