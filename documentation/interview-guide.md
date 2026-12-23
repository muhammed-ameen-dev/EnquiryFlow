# EnquiryFlow — Technical Interview Guide
*Grounded strictly in the actual implemented codebase (`backend/` + `frontend/`).*

---

## 1. 30-Second Elevator Pitch
"EnquiryFlow solves **Scenario 2** from the Nippon Toyota brief: a coaching institute with four admission counsellors who track walk-in and phone enquiries on paper or personal phones, causing missed follow-ups and zero visibility for the Director. It is a full-stack **Django REST Framework + React (Vite) + SQLite** CRM that centralises enquiries, tracks counsellor assignment and follow-up history, converts interested leads into confirmed admissions with a fee snapshot, records manual payments with overpayment protection, and gives all five roles live database-derived dashboards."

---

## 2. Actual Architecture
```text
React 18 + Vite (:5173)  ──[Axios + Authorization: Token <key>]──▶  Django 5.2 + DRF (:8000)  ──[ORM]──▶  SQLite (db.sqlite3)
```
- **Why Django + DRF?** Built-in password hashing (`pbkdf2_sha256`), migrations, ORM aggregations (`Count`, `Sum`, `Q`, `Coalesce`), `TokenAuthentication`, and clean ViewSet routing.
  - `frontend/src/components/`: `StatCard`, `StatusBadge`, `Modal`, `ReceiptModal` (browser print receipt via `@media print`), `ProgressBar`, `AlertBanner`, `RoleGuard`.
- **Why React + Vite + Plain CSS?** Fast dev build, reusable components, zero unnecessary UI/chart/state-management bloat.
- **Why SQLite?** Zero setup for a local prototype; portable to PostgreSQL later because all queries use Django's ORM.
- **Backend apps (`backend/apps/`):**
  - `accounts`: Custom `User`, Token login/logout/me, centralized RBAC (`permissions.py`), Admin User CRUD, `seed_data` command.
  - `courses`: `Course` CRUD with safe deletion protection (`409 Conflict`).
  - `enquiries`: `Enquiry`, `EnquiryAssignment`, `Interaction`, `FollowUp`, duplicate warning, status transitions, atomic assign/reassign & convert.
  - `admissions`: `Admission` (fee snapshot) & immutable `Payment` ledger.
  - `dashboard`: Five read-only ORM-aggregated dashboard views.

---

## 3. All 8 Database Models (and Key Decisions)
| Model | Purpose | Key Constraints / Decisions |
| :--- | :--- | :--- |
| `accounts.User` | Extends `AbstractUser` with `role` (`TextChoices`) | 5 fixed roles (`DIRECTOR`, `ADMIN`, `ADMISSION_MANAGER`, `COUNSELLOR`, `ACCOUNTS`). No separate `Role` lookup table — simpler, zero extra joins. Unique `email`. |
| `courses.Course` | Standardized course catalog | `CheckConstraint`: `duration_months > 0`, `fee > 0`. `PROTECT` FK prevents deleting courses referenced by enquiries/admissions. |
| `enquiries.Enquiry` | Central student/parent enquiry | Indexes on `(status, assigned_counsellor)`, `(phone, course)`, `enquiry_date`. `assigned_counsellor` is nullable (`SET_NULL`). `ENQ-0001` code computed dynamically via `@property`. |
| `enquiries.EnquiryAssignment` | Assignment/reassignment audit log | Tracks `previous_counsellor`, `new_counsellor`, `assigned_by`, `reason`, `assigned_at`. |
| `enquiries.Interaction` | Past calls/visits & parent feedback | Immutable history of conversations (`channel`, `notes`, `customer_feedback`, `interacted_at`). |
| `enquiries.FollowUp` | Scheduled callbacks | `is_overdue` is a computed `@property` (`status == PENDING and scheduled_for < now()`), avoiding stale database flags. |
| `admissions.Admission` | Confirmed admission (`OneToOne` to `Enquiry`) | Guarantees max 1 admission per enquiry. Snapshots `agreed_fee` from `Course.fee` at conversion so future fee edits never corrupt historical balances. |
| `admissions.Payment` | Immutable fee payment ledger | `CheckConstraint`: `amount > 0`. No edit/delete API endpoints. `total_paid`, `outstanding_balance`, and `payment_status` are computed dynamically instead of cached columns. |

---

## 4. Authentication & RBAC
- **Mechanism:** DRF built-in `TokenAuthentication` (`Authorization: Token <key>` attached by Axios interceptor in `frontend/src/services/api.js`).
- **Why Token instead of Cookie Session?** Avoids cross-origin CSRF complexity between `:5173` and `:8000` during local development while staying built into DRF (no extra JWT package).
- **Revocation:**
  - `POST /api/auth/logout/` deletes the `Token` row in SQLite immediately.
  - Deactivating a user (`toggle-active` or `PATCH is_active=False`) deletes their `Token` rows immediately and blocks login (`403`).
- **Stale token fix:** `LoginView` sets `authentication_classes = []` so a lingering invalid header never blocks logging in again.
- **Server-side RBAC:** Every ViewSet checks `request.user.is_active` and `request.user.role` in `apps/accounts/permissions.py`. React `RoleGuard` and sidebar hiding are UX only — real protection lives on Django.
- **Counsellor isolation:** `EnquiryViewSet.get_queryset()` filters `assigned_counsellor=request.user`, returning `404` if another counsellor's ID is probed directly.
- **Trade-off note:** Storing the token in `localStorage` is acceptable for a local prototype; in production, `HttpOnly`/`Secure` cookies or rotated short-lived tokens should be used.

---

## 5. Key API Endpoints & HTTP Status Codes
- `POST /api/auth/login/` (`200`, `401` bad creds, `403` inactive) | `POST /api/auth/logout/` | `GET /api/auth/me/`
- `GET/POST/PATCH /api/users/` (Admin only) | `POST /api/users/{id}/toggle-active/` | `GET /api/users/counsellors/` (Admin & Manager, includes live workload)
- `GET /api/courses/` (all roles) | `POST/PATCH/DELETE /api/courses/` (Admin; `409` if referenced)
- `GET/POST/PATCH /api/enquiries/` (`409 POSSIBLE_DUPLICATE` unless `confirm_duplicate: true`)
- `POST /api/enquiries/{id}/assign/` (Admin & Manager; blocked after admission)
- `POST /api/enquiries/{id}/interactions/` (auto-advances `NEW → CONTACTED`)
- `POST /api/enquiries/{id}/follow-ups/` | `GET/PATCH /api/follow-ups/` (`bucket=overdue|today|upcoming|completed`)
- `POST /api/enquiries/{id}/convert/` (`INTERESTED` only; `409` if already converted)
- `GET /api/admissions/` (scoped for Counsellors) | `POST /api/admissions/{id}/payments/` (Accounts only; `400` on overpayment/zero/post-PAID)
- `GET /api/payments/` (Accounts & Director RO; `search`, `method`, `date_from`, `date_to`)
- `GET /api/dashboard/{director,admin,manager,counsellor,accounts}/`

---

## 6. Core Business Logic & Atomic Transactions
1. **Reassignment (`assign`):** Wrapped in `transaction.atomic()`. Updates `enquiry.assigned_counsellor`, creates `EnquiryAssignment`, and moves only **`PENDING`** follow-ups to the new owner (`COMPLETED` follow-ups stay credited to whoever handled them).
2. **Admission Conversion (`convert`):** Wrapped in `transaction.atomic()` with `select_for_update()`. Requires `status == INTERESTED`, checks no existing `Admission`, copies `Course.fee` into `agreed_fee`, sets status to `ADMISSION_CONFIRMED`, and auto-cancels remaining `PENDING` follow-ups.
3. **Payment Recording (`record_payment`):** Wrapped in `transaction.atomic()` with `select_for_update()`. Sums existing payments, rejects `amount <= 0` or `amount > remaining`, and creates an immutable `Payment` with sequential `RCP-YYYY-NNNN`.
4. **Financial separation:**
   - **Confirmed Admission Value** = `SUM(Admission.agreed_fee)` (committed fees)
   - **Total Collected Payments** = `SUM(Payment.amount)` (actual money received)
   - **Outstanding Fees** = `Admission Value - Collected Payments`
   *(Never label total course fees as revenue collected!)*

---

## 7. Real Bugs Caught & Fixed During Testing (Great Interview Story!)
1. **Stale-token login bug:** `LoginView` ran default `TokenAuthentication`, causing `401` when re-logging in with an old token header → fixed with `authentication_classes = []`.
2. **Formatted phone duplicate bug:** `icontains` missed `"+91 98470-12345"` when searching `"9847012345"` → fixed by normalizing digits before comparing.
3. **Stale prefetch bug:** After logging an interaction + scheduling a follow-up inside `add_interaction`, DRF serialized the old prefetched empty lists → fixed by re-fetching via `self.get_queryset().get(pk=enquiry.pk)` before responding.
4. **Duplicate warning privacy leak:** Masked `id`/`student_name` with `can_view: false` so Counsellor 2 cannot probe Counsellor 1's enquiry.
5. **Post-admission & Admin PATCH hardening:** Blocked changing `course`, reassigning, or mutating cancelled follow-ups after admission confirmation; blocked Admin self-deactivation/self-role change via `PATCH` and deleted tokens on deactivation.

---

## 8. Likely Interview Questions & Crisp Answers
1. **Why keep `Admin` and `Admission Manager` separate?**
   *Separation of duties: Admin configures users, roles, and courses; Admission Manager supervises the 4 counsellors, tracks overdue callbacks, and balances workload.*
2. **Why `agreed_fee` on `Admission` instead of reading `Course.fee`?**
   *If Admin raises NEET fees from ₹1,25,000 to ₹1,40,000 next term, reading `Course.fee` dynamically would silently corrupt every past student's outstanding balance.*
3. **Why not store `outstanding_balance` as a column on `Admission`?**
   *Cached balances drift if a write fails or updates happen concurrently. Computing `agreed_fee - SUM(payments.amount)` guarantees the ledger is always the single source of truth.*
4. **How do you prevent double payment / race conditions?**
   *`transaction.atomic()` combined with `Admission.objects.select_for_update()` before summing paid amounts and checking against `agreed_fee`.*
5. **Why `Interested` ≠ `Admission Confirmed`?**
   *Many interested parents never enroll. Keeping them separate gives the Director an honest conversion rate and prevents Accounts from tracking unpaid non-students.*
6. **Why no `Role` table?**
   *There are 5 fixed business roles; a validated `TextChoices` field on custom `User` keeps queries simpler with zero extra joins.*
7. **How does `counsellor2` get stopped from reading `counsellor1`'s enquiry?**
   *Even if they guess `/api/enquiries/5/`, `EnquiryViewSet.get_queryset()` filters by `assigned_counsellor=request.user`, so Django returns `404` without confirming the record exists.*
8. **What happens to `PENDING` follow-ups when an enquiry is reassigned or admitted?**
   *On reassignment, `PENDING` follow-ups transfer to the new counsellor (`COMPLETED` stays intact). On admission conversion, `PENDING` follow-ups are auto-cancelled to prevent phantom overdue alerts.*
9. **What is `is_unattended`?**
   *An active enquiry that is either still `NEW` with zero interactions after 24 hours (`UNATTENDED_ENQUIRY_HOURS`), or has an overdue `PENDING` follow-up.*
10. **What would you change before deploying this to production?**
    *Switch SQLite to PostgreSQL, move tokens out of `localStorage` into `HttpOnly` cookies or short-lived rotated JWTs, add `normalized_phone` DB index, configure HTTPS & `DEBUG=False`, add CI tests, and consider async reminders (email/WhatsApp) only when business volume justifies it.*
