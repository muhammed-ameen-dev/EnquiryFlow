# EnquiryFlow — Approach and Design Note
**Nippon Toyota Software Development Internship Assignment — Scenario 2**

---

## 1. The Business Problem & How EnquiryFlow Solves It

The coaching institute relies on four admission counsellors who record walk-in and phone enquiries on paper or personal phones. That creates three gaps: **lost enquiries**, **missed follow-ups**, and **zero visibility** for the Director into conversions or counsellor performance.

**EnquiryFlow** replaces paper and personal notes with a centralised web CRM built around a clear end-to-end pipeline:

`Enquiry Created → Assigned → Contacted / Follow-up Scheduled → Interested → Converted to Admission → Payment Recorded → Live Management Dashboards`

---

## 2. Technology Stack & Why It Was Chosen

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Backend** | Python 3.11, Django 5.2, Django REST Framework 3.16 | Rapid structured REST APIs, mature ORM aggregations (`Count`, `Sum`, `Q`, `Coalesce`), built-in password hashing & token authentication, migrations. |
| **Frontend** | React 18, JavaScript, Vite 6, React Router 6, Axios, Plain CSS | Fast modular UI with reusable components, centralized API/error handling, zero unnecessary build/framework overhead. |
- **Database:** SQLite (`TIME_ZONE = "Asia/Kolkata"`, `USE_TZ = True`) — zero-setup relational DB ideal for a focused local prototype; easily portable to PostgreSQL via Django ORM.
| **Auth** | DRF built-in `TokenAuthentication` | Avoids third-party JWT libraries and cross-origin CSRF issues between `:5173` and `:8000`; logout and account deactivation revoke tokens immediately on the server. |
| **CORS / Config** | `django-cors-headers`, `python-dotenv` | Minimal 4-package backend footprint. |

---

## 3. System Modules & Database Decisions

The backend is organized into 5 domain apps (`accounts`, `courses`, `enquiries`, `admissions`, `dashboard`) backed by **8 normalized relational models**:

1. **`accounts.User`** — Custom `AbstractUser` with a validated `TextChoices` `role` field (`DIRECTOR`, `ADMIN`, `ADMISSION_MANAGER`, `COUNSELLOR`, `ACCOUNTS`). A separate `Role` lookup table was avoided because the five roles are fixed business roles.
2. **`courses.Course`** — Standardized course catalog (`duration_months > 0`, `fee > 0` check constraints). Protected against deletion when referenced by enquiries/admissions (`409 Conflict`, soft deactivation preferred).
3. **`enquiries.Enquiry`** — Central enquiry register (`source`, `status`, `course`, nullable `assigned_counsellor`). Indexes on `(status, assigned_counsellor)`, `(phone, course)`, and `enquiry_date`. Readable `ENQ-0001` code is computed dynamically.
4. **`enquiries.EnquiryAssignment`** — Audit trail recording every manual assignment and reassignment (from, to, by whom, reason, timestamp).
5. **`enquiries.Interaction`** — Immutable log of past calls, visits, messages, and parent feedback.
6. **`enquiries.FollowUp`** — Scheduled follow-up tasks (`PENDING`, `COMPLETED`, `MISSED`, `CANCELLED`). `is_overdue` is computed live against `timezone.now()` rather than stored as a stale flag.
7. **`admissions.Admission`** — Linked `OneToOne` to `Enquiry` (`on_delete=PROTECT`) to prevent duplicate conversion. Snapshots `agreed_fee` from `Course.fee` at conversion time so future fee edits never corrupt historical balances.
8. **`admissions.Payment`** — Immutable manual payment ledger (`amount > 0` check constraint). Total paid, outstanding balance, and payment status (`UNPAID`/`PARTIAL`/`PAID`) are calculated dynamically instead of caching mutable balance columns.

---

## 4. Key Design & Security Decisions

- **Server-side RBAC (never frontend-only):** Every DRF endpoint checks `request.user.is_active` and `request.user.role` via centralized classes in `apps/accounts/permissions.py`. Counsellors are scoped at the queryset level (`assigned_counsellor=request.user`), returning `404` if another counsellor's ID is probed directly.
- **Role separation:** `Admin` manages accounts, courses, and overall enquiries; `Admission Manager` supervises the 4 counsellors and follow-ups; `Director` is strictly read-only; `Accounts Staff` handles only confirmed admissions and payments.
- **Atomic workflow integrity (`transaction.atomic()`):**
  - **Reassignment:** Blocked after `ADMISSION_CONFIRMED`. Logs `EnquiryAssignment` and moves all `PENDING` follow-ups to the new counsellor while leaving historical `COMPLETED` follow-ups credited to the original counsellor.
  - **Conversion:** Locks the enquiry row, verifies status is `INTERESTED`, creates a single `Admission` with fee snapshot, sets enquiry status to `ADMISSION_CONFIRMED`, and auto-cancels remaining `PENDING` follow-ups (which cannot be mutated afterward).
  - **Payments:** Locks the admission row and rejects `amount <= 0`, payments after `PAID`, or any overpayment exceeding the remaining balance.
  - **Fresh serialization:** `EnquiryViewSet` re-fetches via `self.get_queryset().get(pk=...)` after writes so prefetched nested lists (`interactions`, `follow_ups`, `assignments`, `admission`) are always returned up to date.
- **User account hardening:** Both `toggle-active` and `PATCH /api/users/{id}/` block Admin self-deactivation/self-role changes and immediately delete auth tokens when `is_active` is set to `False`. Deactivating a counsellor with open enquiries returns a warning with `open_enquiries_count`.
- **Distinct financial metrics:** Dashboards always separate **Confirmed Admission Value** (sum of agreed fees), **Total Collected Payments** (actual receipts), and **Outstanding Fees** (difference).
- **Duplicate detection & privacy:** Normalizes phone digits across non-confirmed enquiries (ignoring spaces/hyphens/country prefixes) and returns `409 POSSIBLE_DUPLICATE` with matches, allowing explicit user confirmation (`confirm_duplicate: true`). For counsellors, matches owned by another counsellor are masked (`can_view: false`, `id: null`).
- **Frontend integration essentials:** Includes Edit Enquiry modal (course locked after confirmation), client-side required validation on enquiry creation, URL query-param filter syncing, follow-up rescheduling, and payment ledger date range filters (`date_from` / `date_to`).
- **Login resilience:** `LoginView` uses `authentication_classes = []` so an expired/stale `Authorization` header never blocks re-login.
- **Prototype auth trade-off:** The auth token is stored in `localStorage` for local prototype simplicity; in a production deployment, `HttpOnly`/`Secure` cookies or short-lived rotated tokens should be used.

---

## 5. Scope Deliberately Excluded

- Live payment gateways (Razorpay/Stripe) and automated invoicing/PDF receipts.
- Automated SMS/WhatsApp/email reminder services (would require Redis/Celery & paid APIs).
- Full accounting/GST/payroll features beyond admission fee collection.
- Student Management / LMS features (attendance, exams, batches, timetables, parent portal).
- Public website enquiry form, AI lead scoring, or automatic round-robin assignment.
- CSV report exports, complex charting libraries (lightweight CSS bars used instead), multi-branch/multi-tenant support, Docker, and cloud deployment.

---

## 6. Known Prototype Limitations

- Tokens remain valid until explicit logout or user deactivation (no token expiry rotation).
- `localStorage` token storage is appropriate for local demo use only, not hardened production hosting.
- SQLite is intended for single-instance local development.
- Duplicate phone check scans non-confirmed enquiries in Python after stripping formatting; for tens of thousands of leads, adding an indexed `normalized_phone` column is the recommended production optimization.
