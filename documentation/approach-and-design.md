# EnquiryFlow — Approach and Design Note
**Nippon Toyota Software Development Internship Assignment — Scenario 2: Coaching Institute Enquiries**

---

## 1. Selected Scenario & Business Problem
**Selected Scenario:** Scenario 2 — *Coaching institute enquiries* (*Business-case scenarios* PDF, page 2). Scenario 1 (*Appliance service contracts*) is excluded.

A coaching institute with four admission counsellors records walk-in and phone enquiries on paper or personal phones. Many enquiries are never followed up, leaving the Director with no reliable way to see how many enquiries convert into admissions or which counsellor performs best.

**Official PDF note:** Authentication, deployment, and visual polish are *not* mandated by the PDF. Staff authentication and the five-role structure were implemented to satisfy additional mentor guidance.

---

## 2. Clarifying Questions & Adopted Assumptions

| # | Topic | Clarifying Question | Adopted Assumption |
| :--- | :--- | :--- | :--- |
| 1 | Enquiry Sources | Only walk-in/phone, or also website/referrals? | Core `Walk-in` and `Phone call`, plus manual `Website` and `Other / Referral`. No external webhooks. |
| 2 | Enquiry Creation | Who registers enquiries? | Admin, Admission Manager, and Counsellors. Counsellor entries auto-assign to creator; Admin/Manager entries start unassigned. |
| 3 | Lead Assignment | Manual, round-robin, or expertise-based? | Manual assignment with live open workload counts displayed. |
| 4 | Reassignment | Who reassigns unattended leads, and when? | Both Admin and Admission Manager may assign/reassign. Unattended = `NEW` > 24h with no interaction, or overdue `PENDING` follow-up. |
| 5 | Pipeline Statuses | Exact stages and reopen rules? | `New`, `Contacted`, `Interested`, `Follow-up Required`, `Not Interested`, `Lost`, `Admission Confirmed`. Only Admin/Manager reopen closed leads. `Interested` ≠ `Admission Confirmed`. |
| 6 | Follow-ups | Date/time required? | Stored with `scheduled_for`, mode, purpose, status, outcome. Overdue is computed dynamically against `timezone.now()`. |
| 7 | Admission Confirmation | Verbal confirmation vs. first payment? | Explicit **Convert to Admission** action once `INTERESTED`, even before payment (starts `UNPAID`). |
| 8 | Fees & Payments | Full, installments, or discounts? | `Course.fee` snapshotted onto `Admission.agreed_fee`. Supports full & partial payments (`Cash`, `UPI`, `Bank Transfer`, `Card`). Discounts excluded. |
| 9 | Conversion Formula | Denominator? | `Confirmed Admissions ÷ Total Enquiries × 100` (shown on Director dashboard). |
| 10 | Duplicate Enquiries | Block or warn? | Soft `409 POSSIBLE_DUPLICATE` warning on normalized phone digits + (same course or active lead); masked for other counsellors (`can_view: false`). |
| 11 | Visibility & Auth | Backend access control? | Real Django **DRF `TokenAuthentication`** + server-side RBAC. Director is read-only; Counsellors see only own leads (`404` on direct probe); Accounts sees only admissions/payments. |
| 12 | Branches & Batches | Single or multi-branch? | Single branch; no batch/timetable/LMS management. |

---

## 3. System Architecture & API Communication
- **Frontend:** React 18, JavaScript, Vite 6, React Router 6, Axios, Plain CSS (`http://localhost:5173`).
- **Backend:** Python 3.11, Django 5.2, Django REST Framework 3.16, `django-cors-headers`, `python-dotenv` (`http://localhost:8000/api/`).
- **Database:** SQLite (`backend/db.sqlite3`, `TIME_ZONE = "Asia/Kolkata"`, `USE_TZ = True`).
- **Communication:** JSON REST APIs over HTTP. Axios attaches `Authorization: Token <key>` via request interceptor and redirects to `/login` on `401`.

---

## 4. Database Design & Relationships (8 Models)
1. **`accounts.User`** — Custom `AbstractUser` with validated `TextChoices` `role` (5 fixed roles), unique `email`, `phone`, `is_active`.
2. **`courses.Course`** — `name`, `code`, `description`, `duration_months > 0`, `fee > 0`, `is_active` (`PROTECT` from deletion when referenced).
3. **`enquiries.Enquiry`** — Student/parent contact, `course` (`PROTECT`), `source`, `enquiry_date`, nullable `assigned_counsellor` (`SET_NULL`), `created_by` (`PROTECT`), `status` (7 choices), `remarks`.
4. **`enquiries.EnquiryAssignment`** — Assignment/reassignment audit trail (`previous_counsellor`, `new_counsellor`, `assigned_by`, `reason`, `assigned_at`).
5. **`enquiries.Interaction`** — Past conversation log & customer feedback (`channel`, `notes`, `customer_feedback`, `interacted_at`).
6. **`enquiries.FollowUp`** — Scheduled callback (`assigned_to`, `scheduled_for`, `mode`, `status`, `purpose`, `outcome_notes`, `completed_at`).
7. **`admissions.Admission`** — `OneToOne` to `Enquiry` (`PROTECT`), `admission_ref` (`ADM-YYYY-NNNN`), `course` (`PROTECT`), **`agreed_fee` snapshot**, `admission_date`, `converted_by`.
8. **`admissions.Payment`** — Immutable ledger (`receipt_no` `RCP-YYYY-NNNN`, `admission` `PROTECT`, `amount > 0`, `payment_date`, `method`, `transaction_ref`, `recorded_by`).

---

## 5. User Roles & Permissions Summary
- **Director:** Read-only executive dashboard, enquiries, follow-ups, admissions, courses, payment ledger.
- **Admin:** Full user/role/course management, enquiry creation/editing, assign & reassign, view admissions.
- **Admission Manager:** Team dashboard across all 4 counsellors, enquiry creation/editing, assign & reassign, follow-ups, view admissions.
- **Admission Counsellor (×4):** Own dashboard, create enquiries (auto-assigned), view/edit own assigned enquiries & follow-ups, log feedback, convert `INTERESTED` enquiries to admissions.
- **Accounts Staff:** Accounts dashboard, view confirmed admissions, record manual payments, view payment history, print receipts (`ReceiptModal`).

---

## 6. Enquiry-to-Admission Workflow
`New Enquiry → Assigned Counsellor → Contacted (log interaction & feedback) → Follow-up Required (schedule/reschedule) → Interested → Admission Confirmed (OneToOne Admission + fee snapshot + pending follow-ups cancelled) → Payment Recording (partial/full, overpayment blocked) → Printable Receipt → Live Director & Manager Reporting`

---

## 7. Key Design Decisions
- **DRF `TokenAuthentication` (not JWT):** Built directly into DRF with zero extra packages, avoids cross-origin CSRF complexity between `:5173` and `:8000`, and enables instant server-side revocation on logout or account deactivation. `LoginView` disables auth classes so stale tokens never block re-login.
- **Custom `User` + `TextChoices` role:** No redundant `Role` table for 5 fixed roles.
- **Fee snapshot (`agreed_fee`):** Course price updates never corrupt historical admissions or balances.
- **Computed balances & overdue flags:** No stale cached `balance` or `is_overdue` columns.
- **Atomic writes (`transaction.atomic()` + `select_for_update()`):** Protect reassignment, admission conversion, and payment recording.
- **Fresh re-fetch after writes:** `EnquiryViewSet` re-queries after saving so prefetched nested lists never return stale data.
- **Financial clarity:** Always separates **Confirmed Admission Value**, **Total Collected Payments**, and **Outstanding Fees**.
- **Duplicate privacy masking:** Counsellors never see another counsellor's enquiry ID or student name inside `409` duplicate warnings.

---

## 8. Scope Deliberately Excluded
- Live payment gateways (Razorpay/Stripe) and server-side PDF libraries (browser `@media print` receipt used instead).
- Automated SMS/WhatsApp/email reminders (Redis/Celery/third-party APIs).
- Full accounting/GST invoicing/payroll, student discounts/scholarships.
- LMS features (attendance, exams, timetables, batches, parent portal).
- Public website enquiry form, AI lead scoring, automatic round-robin routing.
- CSV report exports, complex chart libraries, multi-branch/multi-tenant support, Docker, cloud deployment.
