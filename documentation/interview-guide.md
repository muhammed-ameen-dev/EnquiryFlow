# EnquiryFlow — Technical Interview Guide
*Grounded strictly in the actual implemented codebase (`backend/` + `frontend/`).*

---

## 1. What Is EnquiryFlow & Why Was It Built?
- **What is a CRM?** *Customer Relationship Management* software centralises customer/lead contacts, interaction history, follow-up reminders, and conversion tracking in one system so teams stop losing opportunities in spreadsheets, paper notes, or personal phones.
- **What is EnquiryFlow?** A focused coaching-institute CRM built for **Nippon Toyota's internship assignment (Scenario 2)**. It replaces paper slips and personal phone logs used by four admission counsellors with centralised enquiry management, follow-up tracking, admission conversion, manual fee payment records, printable receipts, and five role-specific dashboards.

---

## 2. Actual Architecture
```text
React 18 + Vite (:5173)  ──[Axios + Authorization: Token <key>]──▶  Django 5.2 + DRF (:8000)  ──[ORM]──▶  SQLite (db.sqlite3)
```
- **Frontend (`frontend/src/`):** React 18, JavaScript, Vite 6, React Router 6, Axios (`src/services/api.js`), Plain CSS (`tokens.css`, `global.css`). Shared components: `StatCard`, `StatusBadge`, `Modal`, `ReceiptModal` (`@media print`), `ProgressBar`, `AlertBanner`, `RoleGuard`.
- **Backend (`backend/apps/`):**
  - `accounts`: Custom `User`, DRF Token auth, centralized RBAC (`permissions.py`), Admin User CRUD, `seed_data`.
  - `courses`: `Course` CRUD with safe delete protection (`409`).
  - `enquiries`: `Enquiry`, `EnquiryAssignment`, `Interaction`, `FollowUp`, duplicate warning, status transitions, atomic assign/reassign & convert.
  - `admissions`: `Admission` (fee snapshot) & immutable `Payment` ledger.
  - `dashboard`: Five read-only ORM-aggregated dashboard views.
- **REST API communication:** Axios attaches `Authorization: Token <key>` via a request interceptor; a response interceptor clears `localStorage` and redirects to `/login` on `401`.

---

## 3. Database Structure (8 Models)
| Model | Key Fields & Constraints |
| :--- | :--- |
| `accounts.User` | Custom `AbstractUser` with `role` `TextChoices` (5 fixed roles), unique `email`, `phone`, `is_active`. No separate `Role` lookup table. |
| `courses.Course` | `name` (unique), `code` (unique nullable), `duration_months > 0`, `fee > 0`, `is_active`. `PROTECT` FK blocks deletion when referenced. |
| `enquiries.Enquiry` | Contact details, `course` (`PROTECT`), `source`, `enquiry_date`, nullable `assigned_counsellor` (`SET_NULL`), `created_by` (`PROTECT`), `status` (7 choices). Composite indexes on `(status, assigned_counsellor)` and `(phone, course)`. |
| `enquiries.EnquiryAssignment` | Logs `previous_counsellor`, `new_counsellor`, `assigned_by`, `reason`, `assigned_at`. |
| `enquiries.Interaction` | Immutable log of past calls/visits & `customer_feedback`. |
| `enquiries.FollowUp` | Scheduled callbacks (`scheduled_for`, `mode`, `status`, `purpose`, `outcome_notes`, `completed_at`). Computed `is_overdue` property. |
| `admissions.Admission` | `OneToOne` to `Enquiry` (`PROTECT`), unique `ADM-YYYY-NNNN`, `agreed_fee` snapshot (`> 0`), `admission_date`, `converted_by`. |
| `admissions.Payment` | Immutable ledger, unique `RCP-YYYY-NNNN`, `admission` (`PROTECT`), `amount > 0`, `method`, `transaction_ref`, `recorded_by`. |

---

## 4. Authentication — Honest Clarification (DRF Token Auth, NOT JWT)
> **Note:** Our actual implementation uses **DRF's built-in `TokenAuthentication` (`rest_framework.authtoken`)**, **not JWT** (`djangorestframework-simplejwt`).

- **How it works:** `POST /api/auth/login/` verifies password via Django's `authenticate()` (`pbkdf2_sha256`), checks `is_active`, returns `{ token, user }`. The token is stored in `localStorage` and sent as `Authorization: Token <key>`.
- **Why Token Auth instead of JWT?**
  1. Built right into DRF — zero extra packages.
  2. **Instant server-side revocation:** logout and user deactivation delete the `Token` row in SQLite immediately (JWTs stay valid until expiry unless you build a blacklist).
  3. **No cross-origin CSRF headaches** between Vite (`:5173`) and Django (`:8000`).
- **Stale token fix:** `LoginView` sets `authentication_classes = []` so an old invalid token header never blocks logging in again.
- **Prototype limitation:** `localStorage` tokens have no expiry rotation; in production use `HttpOnly` cookies or short-lived rotated tokens over HTTPS.

---

## 5. Role-Based Access Control & Key Workflows
- **Backend enforcement:** Centralized in `apps/accounts/permissions.py`. React `RoleGuard` and sidebar hiding are UX only.
- **Counsellor isolation:** `EnquiryViewSet.get_queryset()` filters `assigned_counsellor=request.user`, returning `404` when probing another counsellor's ID.
- **Assignment & reassignment (`transaction.atomic()`):** Admin & Manager can assign/reassign (blocked post-admission); logs `EnquiryAssignment` and moves **`PENDING`** follow-ups to the new owner while keeping `COMPLETED` follow-ups credited to whoever handled them.
- **Follow-ups:** `overdue`, `today`, `upcoming`, `completed` buckets computed dynamically using `TIME_ZONE = "Asia/Kolkata"`.
- **Admission conversion (`transaction.atomic()` + `select_for_update()`):** Requires `INTERESTED` status, enforces 1-to-1 `Admission`, snapshots `agreed_fee`, sets `ADMISSION_CONFIRMED`, cancels pending follow-ups.
- **Payments:** Accounts Staff only; locks admission row, rejects `amount <= 0`, overpayment, or post-`PAID` payments. Printable receipt via `ReceiptModal.jsx` + `@media print`.
- **Dashboard calculations:** Always separates **Confirmed Admission Value** (`SUM(agreed_fee)`), **Total Collected Payments** (`SUM(Payment.amount)`), and **Outstanding Fees** (difference). Conversion rate = `Confirmed Admissions ÷ Total Enquiries × 100`.

---

## 6. Technical Challenges Solved (Real Bugs Found in Testing)
1. **Stale-token re-login bug (`401`):** Fixed by setting `authentication_classes = []` on `LoginView`.
2. **Formatted phone duplicate bug:** `icontains` missed `"+91 98470-12345"` → fixed by normalizing digits before comparing + masking other counsellors' matches (`can_view: false`).
3. **Stale prefetch bug:** After creating an interaction/follow-up inside `add_interaction`, DRF serialized old empty prefetched lists → fixed by re-fetching via `self.get_queryset().get(pk=enquiry.pk)`.
4. **Post-admission & Admin PATCH guards:** Blocked changing `course`, reassigning, or mutating auto-cancelled follow-ups after confirmation; blocked Admin self-deactivation/role-change via `PATCH` and deleted tokens on deactivation.

---

## 7. Realistic Interview Questions & Accurate Answers
1. **Why not use JWT?** *Our prototype uses DRF `TokenAuthentication` because it is built into DRF, supports immediate server-side revocation on logout/deactivation, and keeps dependencies minimal.*
2. **Why keep `Admin` and `Admission Manager` separate?** *Separation of duties: Admin manages accounts/courses/configuration; Admission Manager supervises the 4 counsellors and follow-ups.*
3. **Why store `agreed_fee` on `Admission` instead of reading `Course.fee`?** *To prevent future course price changes from silently corrupting historical student balances.*
4. **Why compute `outstanding_balance` instead of storing it?** *Single source of truth — summing immutable `Payment` rows prevents cached balance drift.*
5. **How do you prevent concurrent overpayments?** *`transaction.atomic()` with `Admission.objects.select_for_update()` before calculating remaining balance.*
6. **Why keep `Interested` separate from `Admission Confirmed`?** *Not every interested lead enrolls; separating them produces accurate conversion rates and clean Accounts handoff.*
7. **How is `counsellor1`'s data hidden from `counsellor2`?** *Server-side queryset filtering (`assigned_counsellor=request.user`), returning `404` on direct ID requests.*
8. **What happens to pending follow-ups on admission conversion?** *They are auto-cancelled so counsellors do not receive phantom overdue alerts for already-admitted students.*
9. **What are the prototype's honest limitations?** *`localStorage` token storage without expiry rotation, SQLite single-instance DB, Python-side normalized phone scan, no SMS/WhatsApp reminders, and manual browser check still pending.*
10. **How would you deploy this for production?** *PostgreSQL, HTTPS, `DJANGO_DEBUG=False`, env-injected `DJANGO_SECRET_KEY`, `HttpOnly` cookies or rotated tokens, indexed `normalized_phone` column, and automated CI tests.*
