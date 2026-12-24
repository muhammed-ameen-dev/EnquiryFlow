# EnquiryFlow — System Architecture
*Reflects the actual implemented codebase in `backend/` and `frontend/`.*

---

## 1. High-Level Architecture

```text
┌─────────────────────────────────────┐         HTTP / JSON          ┌────────────────────────────────────┐
│  Frontend — React 18 + Vite (:5173) │ ◀──────────────────────────▶ │  Backend — Django 5.2 + DRF (:8000)│
│  React Router 6 + Axios + Plain CSS │  Authorization: Token <key>  │  corsheaders + TokenAuthentication │
└─────────────────────────────────────┘                              └─────────────────┬──────────────────┘
                                                                                       │ Django ORM
                                                                                       ▼
                                                                     ┌────────────────────────────────────┐
                                                                     │  Database — SQLite (db.sqlite3)    │
                                                                     │  TIME_ZONE = Asia/Kolkata          │
                                                                     └────────────────────────────────────┘
```

---

## 2. Database Entities & Relationships (8 Models)

1. **`accounts.User`** (extends `AbstractUser`) — `email` (unique), `role` (`TextChoices`: `DIRECTOR`, `ADMIN`, `ADMISSION_MANAGER`, `COUNSELLOR`, `ACCOUNTS`), `phone`, `is_active`, `updated_at`. Computed `full_name`.
2. **`courses.Course`** — `name` (unique), `code` (unique, nullable), `description`, `duration_months` (`CHECK > 0`), `fee` (`Decimal(10,2)`, `CHECK > 0`), `is_active`.
3. **`enquiries.Enquiry`** — `student_name`, `parent_name`, `phone` (indexed), `email`, `course` (`FK PROTECT`), `source` (`WALK_IN|PHONE|WEBSITE|OTHER`), `enquiry_date` (indexed), `assigned_counsellor` (`FK SET_NULL`, nullable), `created_by` (`FK PROTECT`), `status` (indexed, 7 choices), `remarks`. Computed `enquiry_code` (`ENQ-0001`). Composite indexes: `(status, assigned_counsellor)`, `(phone, course)`.
4. **`enquiries.EnquiryAssignment`** — `enquiry` (`FK CASCADE`), `previous_counsellor` (`SET_NULL`), `new_counsellor` (`SET_NULL`), `assigned_by` (`PROTECT`), `reason`, `assigned_at`.
5. **`enquiries.Interaction`** — `enquiry` (`FK CASCADE`), `recorded_by` (`PROTECT`), `channel` (`CALL|WALK_IN|WHATSAPP|EMAIL|OTHER`), `notes`, `customer_feedback`, `interacted_at`.
6. **`enquiries.FollowUp`** — `enquiry` (`FK CASCADE`), `assigned_to` (`PROTECT`, indexed), `created_by` (`PROTECT`), `scheduled_for` (indexed), `mode` (`CALL|WALK_IN|WHATSAPP|OTHER`), `status` (`PENDING|COMPLETED|MISSED|CANCELLED`), `purpose`, `outcome_notes`, `completed_at`. Computed `is_overdue`.
7. **`admissions.Admission`** — `admission_ref` (unique `ADM-YYYY-NNNN`), `enquiry` (`OneToOne PROTECT`), `course` (`FK PROTECT`), `agreed_fee` (`CHECK > 0`, snapshot), `admission_date`, `converted_by` (`PROTECT`), `notes`. Computed `total_paid`, `outstanding_balance`, `payment_status`.
8. **`admissions.Payment`** — `receipt_no` (unique `RCP-YYYY-NNNN`), `admission` (`FK PROTECT`), `amount` (`CHECK > 0`), `payment_date`, `method` (`CASH|UPI|BANK_TRANSFER|CARD`), `transaction_ref`, `recorded_by` (`PROTECT`), `notes`.

---

## 3. Backend REST API Map (`/api/`)

| Area | Endpoint | Method(s) | Access |
| :--- | :--- | :--- | :--- |
| Auth | `/auth/login/` | `POST` | Public (`authentication_classes = []`) |
| Auth | `/auth/logout/` | `POST` | Authenticated (deletes `Token`) |
| Auth | `/auth/me/` | `GET` | Authenticated |
| Users | `/users/`, `/users/{id}/` | `GET, POST, PATCH` | Admin only |
| Users | `/users/{id}/toggle-active/` | `POST` | Admin only (blocks self, revokes tokens) |
| Users | `/users/counsellors/` | `GET` | Admin, Admission Manager |
| Courses | `/courses/`, `/courses/{id}/` | `GET` / `POST, PATCH, DELETE` | All Auth (read) / Admin (write; `409` if referenced) |
| Enquiries | `/enquiries/`, `/enquiries/{id}/` | `GET, POST, PATCH` | Director (RO), Admin, Manager (all), Counsellor (own only) |
| Enquiries | `/enquiries/{id}/assign/` | `POST` | Admin, Admission Manager (blocked post-admission) |
| Enquiries | `/enquiries/{id}/interactions/` | `POST` | Admin, Manager, Counsellor (own only) |
| Enquiries | `/enquiries/{id}/follow-ups/` | `POST` | Admin, Manager, Counsellor (own only; blocked post-admission) |
| Enquiries | `/enquiries/{id}/convert/` | `POST` | Admin, Manager, Counsellor (own only; `INTERESTED` only) |
| Follow-ups | `/follow-ups/`, `/follow-ups/{id}/` | `GET, PATCH` | Director (RO), Admin, Manager (all), Counsellor (own only) |
| Admissions | `/admissions/`, `/admissions/{id}/` | `GET` | All roles (Counsellor scoped to own converted) |
| Payments | `/admissions/{id}/payments/` | `POST` | Accounts Staff only (atomic overpayment guard) |
| Payments | `/payments/` | `GET` | Accounts Staff, Director (RO) |
| Dashboards | `/dashboard/{director,admin,manager,counsellor,accounts}/` | `GET` | Matching role only |

---

## 4. Authentication & Role Permission Summary

- **Auth:** `rest_framework.authentication.TokenAuthentication`. Token stored in `localStorage` (`enquiryflow_auth_token`) by `AuthContext.jsx`, attached by Axios interceptor (`src/services/api.js`), cleared on logout or `401`.
- **RBAC classes:** Centralized in `backend/apps/accounts/permissions.py`.
- **Data isolation:** Querysets filter `Enquiry`, `FollowUp`, and `Admission` for `COUNSELLOR` so probing another counsellor's record ID returns `404`.
- **Director:** Strictly read-only on all operational APIs.

---

## 5. Frontend Structure (`frontend/src/`)

- `context/AuthContext.jsx` — Login, logout, token restore via `/auth/me/`.
- `services/api.js` & `endpoints.js` — Centralized Axios instance and typed endpoint wrappers.
- `layouts/AppLayout.jsx` — Deep-to-royal blue collapsible sidebar with white graduation-cap lockup and floating white active nav pill, role-aware navigation, translucent topbar with breadcrumb and profile dropdown, responsive mobile drawer.
- `components/` — `BrandLogo`, `InstituteBuildingIllustration`, `StatCard` (including featured focal KPI mode), `StatusBadge`, `Modal`, `ReceiptModal` (single-page A4 printable receipt), `PipelineBarChart`, `MonthlyTrendChart`, `CollectionDonut`, `ProgressBar`, `AlertBanner`, `RoleGuard`.
- `pages/dashboards/` — `DirectorDashboard`, `AdminDashboard`, `ManagerDashboard`, `CounsellorDashboard`, `AccountsDashboard` (each with sky-blue hero welcome banner and role-specific data).
- `pages/` — `LoginPage` (sky-and-cloud two-column layout), `EnquiriesPage`, `EnquiryDetailPage`, `FollowUpsPage`, `AdmissionsPage`, `PaymentsPage`, `CoursesPage`, `UsersPage`.
- `styles/` — `tokens.css` (Sky & Royal Blue design tokens, `Plus Jakarta Sans` + `Inter`), `global.css` (layout, hero banners, cards, tables, forms, responsive breakpoints & single-page A4 `@media print` receipt rules).

---

## 6. Core Workflows
1. **Enquiry → Assignment:** Admin/Manager creates unassigned enquiry (or Counsellor creates auto-assigned enquiry); duplicate check warns (`409`). Admin/Manager assigns or reassigns (`EnquiryAssignment` logged, `PENDING` follow-ups transferred).
2. **Contact → Follow-up:** Counsellor logs interaction (`NEW → CONTACTED`), records feedback, schedules/reschedules follow-up. Dynamic `overdue`/`today`/`upcoming`/`completed` buckets prevent missed leads.
3. **Interested → Admission:** Counsellor sets `INTERESTED`, then explicitly triggers **Convert to Admission** (`OneToOne`, snapshots `agreed_fee`, sets `ADMISSION_CONFIRMED`, cancels pending follow-ups).
4. **Payment → Receipt → Dashboard:** Accounts Staff records full or partial payment (`select_for_update()`, rejects overpayment), prints receipt via `ReceiptModal`, and Director dashboard updates `Confirmed Admission Value`, `Total Collected Payments`, and `Outstanding Fees` live from SQLite.
