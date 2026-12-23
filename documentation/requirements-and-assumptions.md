# EnquiryFlow — Clarifying Questions, Requirements & Assumptions
**Nippon Toyota Software Development Internship Assignment — Scenario 2: Coaching Institute Enquiries**

---

## 1. Selected Scenario (Official Source of Truth)

**Scenario 2: Coaching institute enquiries** (*Business-case scenarios* PDF, page 2):

> "We run a coaching institute with four admission counsellors. Parents walk in or call to ask about our courses. Counsellors note the details on paper or in their own phones, and many enquiries are never followed up. Our director has no idea how many enquiries turn into admissions, or which counsellor is closing well. We want to fix this. How would you solve it for us?"

*Scenario 1 (Appliance service contracts) is excluded per the assignment instructions.*

---

## 2. Source-of-Truth Separation (A / B / C / D)

| Category | Source | Items |
| :--- | :--- | :--- |
| **A. Official PDF Requirements** | Attached *Business-case scenarios* PDF | 4 admission counsellors; walk-in & phone enquiry channels; course enquiries; eliminating paper/personal-phone tracking; preventing missed follow-ups; tracking enquiries turning into admissions; Director visibility into conversions and counsellor performance; 3 deliverables; 1-week submission note. |
| **B. Mentor-Provided Requirements** | Parvathy ma'am's guidance | 5 separate roles (Director, Admin, Admission Manager, Admission Counsellor, Accounts Staff); Admin vs. Admission Manager separation; Course CRUD (fees, duration, status); User & role management; manual assignment & reassignment; enquiry pipeline + parent feedback; admission conversion linked to enquiry; manual admission payment recording, pending fees & payment history; role-specific dashboards. |
| **C. Adopted Assumptions** | Working engineering choices | Branding (*EnquiryFlow*, repo `coaching-institute-crm`); lightweight Django built-in Token authentication with seeded demo accounts (no public signup); 7-stage status pipeline; INR currency (`₹`); single branch; soft duplicate warning; `agreed_fee` snapshot at admission; partial payment ledger; dynamic overdue flag; `Website` & `Other / Referral` recorded manually; SQLite local DB. |
| **D. Deferred / Excluded Scope** | Intentionally left out of prototype | Live payment gateways, PDF receipt generation, CSV exports, automated SMS/WhatsApp/email reminders, AI lead scoring, public web-to-lead form, full accounting/GST, LMS/attendance/timetables, multi-branch/multi-tenant support, Docker/Redis/Celery, cloud deployment. |

---

## 3. Clarifying Questions for the Client & Adopted Assumptions

| # | Topic | Question to Raise with the Client | Why Clarification Matters | Adopted Assumption (Category C) | Implementation Impact |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Enquiry Sources** | Do enquiries arrive only via walk-in and phone, or also via website forms, WhatsApp, or referrals? | Determines if external integrations/webhooks are needed. | Core sources are `Walk-in` and `Phone call` (**A**); `Website` and `Other / Referral` are selectable options entered manually by staff. | `source` choice field on `Enquiry`; no third-party integration built. |
| 2 | **Enquiry Creation** | Who creates enquiries—reception/Admin, Admission Manager, or the Counsellors themselves? | Determines creation permissions and default owner state. | Admin, Admission Manager, and Counsellors can create enquiries. Counsellor-created enquiries auto-assign to their creator; Admin/Manager-created enquiries start **unassigned**. | `assigned_counsellor` is nullable; creation view sets owner based on `request.user.role`. |
| 3 | **Lead Assignment** | How should enquiries be distributed across the 4 counsellors—manually, round-robin, or by course expertise? | Automatic routing rules add complexity and may conflict with shift schedules. | Manual assignment only (**B**). Active counsellor open workload counts are shown inside assignment dropdowns. | `/api/enquiries/{id}/assign/` supports manual assign & reassign. |
| 4 | **Reassignment Authority** | After how long is an enquiry considered "unattended", and who may reassign it? | Defines management alerts and prevents unauthorized lead poaching. | Unattended = `NEW` with zero interactions after 24 hours **or** has an overdue pending follow-up. Both **Admin** and **Admission Manager** can assign and reassign. | Reassignment writes `EnquiryAssignment` history and moves `PENDING` follow-ups to the new owner. |
| 5 | **Enquiry Statuses** | What lifecycle stages exist, and can closed leads be reopened? | Inconsistent stages corrupt pipeline counts and conversion rates. | `New`, `Contacted`, `Interested`, `Follow-up Required`, `Not Interested`, `Lost`, `Admission Confirmed`. Only Admin/Manager may reopen `Not Interested`/`Lost`. `Interested` and `Admission Confirmed` remain separate. | Validated `TextChoices` enum + backend transition rules; `ADMISSION_CONFIRMED` only set via `/convert/`. |
| 6 | **Follow-up Rules** | Should follow-ups store date + time, and must every active lead have one scheduled? | Hard-blocking quick walk-in capture can hurt frontline usability. | Follow-ups store `scheduled_for` (date + time), mode, purpose, status (`PENDING`/`COMPLETED`/`MISSED`/`CANCELLED`), and outcome notes. Optional at capture; overdue is computed dynamically. | Dedicated `FollowUp` table; `is_overdue` computed against `timezone.now()`. |
| 7 | **Admission Confirmation** | Does "admission" mean verbal confirmation, document submission, or first fee payment? | Changes total admissions, conversion rate, and Accounts handoff timing. | Admission is confirmed via explicit **Convert to Admission** action once status is `INTERESTED`—even before payment (starts `UNPAID`). | `Admission` links `OneToOne` to `Enquiry`; duplicate conversion returns `409 Conflict`. |
| 8 | **Fees & Payments** | Are fees paid in full, installments, or with student-specific discounts? | Determines ledger complexity and balance calculation. | Course fee is snapshotted into `Admission.agreed_fee` at conversion. Supports full & partial payments via `Cash`, `UPI`, `Bank Transfer`, `Card`. Discounts/scholarships excluded. | Separate immutable `Payment` ledger; backend rejects `amount <= 0` and overpayments. |
| 9 | **Conversion Rate** | Is conversion rate `Admissions ÷ Total Enquiries` or `Admissions ÷ Closed Enquiries`? | Produces different management percentages. | `Confirmed Admissions ÷ Total Enquiries × 100`. Displayed explicitly on the Director dashboard card hint. | Calculated live via Django ORM aggregations. |
| 10 | **Duplicate Enquiries** | Should repeat calls from the same parent be blocked or flagged? | Duplicates distort counts; hard blocks break legitimate multi-course enquiries. | Soft warning on matching normalized phone (ignoring formatting/country prefix) + (same course **or** active lead). Matches belonging to another counsellor are privacy-masked (`can_view: false`). Staff may cancel or explicitly confirm creation. | `POST /api/enquiries/` returns `409 POSSIBLE_DUPLICATE` with matches unless `confirm_duplicate: true`. |
| 11 | **Data Visibility & Auth** | Should the Director be read-only? Can counsellors see each other's enquiries? | Protects lead privacy and ensures honest reporting. | Real lightweight Django Token auth (**C** — PDF says auth is *not required*). Director is read-only; Counsellors see only their own assigned enquiries; Accounts sees only admissions & payments. | Enforced server-side via DRF permission classes & queryset filtering. |
| 12 | **Branches & Batches** | Single institute branch or multi-branch? Do we need batch/timetable management? | Multi-branch/LMS multiplies schema complexity. | Single branch, no multi-tenant or batch/timetable management. | Lean 8-table relational schema. |
