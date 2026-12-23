# EnquiryFlow — Approach, Clarifying Questions & Assumptions
**Nippon Toyota Software Development Internship Assignment — Scenario 2: Coaching Institute Enquiries**

---

## 1. Assignment Problem (Official Source of Truth)
A coaching institute operates with four admission counsellors. Parents walk in or call to enquire about courses, and counsellors currently record details on paper or personal phones. Many enquiries are never followed up, leaving the Director unable to determine how many enquiries convert into admissions or which counsellor is performing well.

**Important separation:**
- **Official PDF requirements:** Scenario 2 problem, 4 admission counsellors, walk-in & phone enquiries, eliminating paper/personal-phone tracking, preventing missed follow-ups, tracking admissions & counsellor performance, and delivering (1) working prototype, (2) clarifying questions & assumptions, and (3) brief approach note. Authentication, deployment, and visual polish are *not* required by the PDF.
- **Mentor-provided guidance:** 5 distinct roles (Director, Admin, Admission Manager, 4 Admission Counsellors, Accounts Staff), Admin vs. Admission Manager separation, Course CRUD, User & Role management, manual assignment & reassignment, feedback history, admission conversion, manual payments, pending fees, payment history, printable receipts, and role dashboards.
- **Adopted engineering decisions:** Branding (*EnquiryFlow*), DRF Token authentication with seeded demo accounts, 7-status pipeline, INR (`₹`), single branch, SQLite, soft duplicate warnings, and `agreed_fee` snapshot.

---

## 2. Clarifying Questions & Adopted Assumptions

| # | Topic | Clarifying Question | Adopted Assumption | Design Impact |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Enquiry Sources | Only walk-in/phone, or also website/referrals? | Core `Walk-in` & `Phone call`, plus manual `Website` & `Other / Referral`. | `source` enum; no live third-party webhooks. |
| 2 | Enquiry Creation | Who registers enquiries? | Admin, Admission Manager, and Counsellors. Counsellor entries auto-assign to creator; Admin/Manager entries start unassigned. | Nullable `assigned_counsellor`; role-based creation logic. |
| 3 | Lead Distribution | Manual, round-robin, or course-based? | Manual assignment with live workload counts. | `POST /api/enquiries/{id}/assign/`; no auto-routing. |
| 4 | Reassignment | Who can reassign unattended leads? | Both Admin and Admission Manager may assign and reassign. Unattended = stale `NEW` (>24h, no interaction) or overdue `PENDING` follow-up. | Atomic reassignment logs `EnquiryAssignment` and moves `PENDING` follow-ups. |
| 5 | Pipeline Statuses | Exact stages & reopening rules? | `New`, `Contacted`, `Interested`, `Follow-up Required`, `Not Interested`, `Lost`, `Admission Confirmed`. Only Admin/Manager reopen closed leads. | `TextChoices` + transition validation; `Interested` ≠ `Admission Confirmed`. |
| 6 | Follow-up Rules | Mandatory date/time? | Date + time + mode + purpose stored; overdue computed dynamically. | Dedicated `FollowUp` table; `is_overdue` property. |
| 7 | Admission Confirmation | What counts as confirmed? | Explicit **Convert to Admission** action once status is `INTERESTED` (starts `UNPAID`). | `OneToOne` `Admission` link; duplicate conversion blocked (`409`). |
| 8 | Fees & Payments | Installments or discounts? | Course fee snapshotted into `Admission.agreed_fee`; partial & full payments allowed; discounts excluded. | Immutable `Payment` ledger; overpayment rejected (`400`). |
| 9 | Conversion Formula | Denominator? | `Confirmed Admissions ÷ Total Enquiries × 100`. | Shown explicitly on Director dashboard card. |
| 10 | Duplicate Enquiries | Block or warn? | Soft warning on normalized phone digits + (same course or active lead); masked for other counsellors (`can_view: false`). | `409 POSSIBLE_DUPLICATE` unless `confirm_duplicate: true`. |
| 11 | Visibility & Auth | Backend security? | Director read-only; Counsellors see only own assigned leads (`404` on probing); Accounts sees only admissions & payments. | DRF `TokenAuthentication` + server-side RBAC. |
| 12 | Branches & Batches | Single or multi-branch? | Single branch; no batch/timetable/LMS management. | Lean 8-model relational schema. |

---

## 3. Scope Implemented vs. Scope Excluded

### Implemented Scope
- Lightweight Django built-in Token auth + RBAC (8 seeded demo accounts, no public signup).
- Admin user & role management (create, edit, activate/deactivate, open-enquiry warning, token revocation).
- Course CRUD with active/inactive toggle and `409` delete protection.
- Enquiry registration, editing, search, multi-filters, URL-synced quick links, and privacy-aware duplicate warning.
- Manual assignment & reassignment with `EnquiryAssignment` audit trail and automatic `PENDING` follow-up transfer.
- Interaction & parent feedback log + follow-up scheduling, completion, rescheduling, and `overdue`/`today`/`upcoming`/`completed` buckets.
- Atomic admission conversion (`INTERESTED` → `ADMISSION_CONFIRMED`) with fee snapshot and auto-cancellation of pending follow-ups.
- Immutable manual payment ledger supporting partial/full payments, overpayment prevention, date/method/search filters, and **printable payment receipts** (`window.print()` via `ReceiptModal.jsx`).
- Five live ORM-aggregated dashboards distinguishing **Confirmed Admission Value**, **Total Collected Payments**, and **Outstanding Fees**.

### Deliberately Excluded
- Live payment gateways (Razorpay/Stripe), automated PDF generation libraries, CSV exports.
- Automated SMS/WhatsApp/email notifications (Redis/Celery/paid APIs).
- Full double-entry accounting, GST invoicing, payroll, scholarships/discounts.
- Full Student Management / LMS (attendance, exams, batches, timetables, parent portal).
- Public website enquiry form, AI lead scoring, automatic round-robin assignment.
- Multi-branch/multi-tenant architecture, Docker, cloud deployment.

---

## 4. Key Design Decisions
- **Custom `User` + `TextChoices` role** (no separate `Role` table for 5 fixed business roles).
- **`agreed_fee` snapshot on `Admission`** (future course fee updates never alter historical balances).
- **Computed balances & `is_overdue` flags** (no stale cached columns).
- **Atomic writes (`transaction.atomic()` + `select_for_update()`)** for assignment, conversion, and payment recording.
- **Fresh re-fetch after writes** in `EnquiryViewSet` so prefetched nested lists never return stale data.
- **No frontend-only role switcher** — every permission check runs on Django.
- **Known prototype limitations:** `localStorage` token storage (local prototype trade-off), no automatic token expiry rotation, SQLite single-instance storage, and Python-side normalized phone scan for duplicate detection.
