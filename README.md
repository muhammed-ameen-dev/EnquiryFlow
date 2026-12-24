# EnquiryFlow

**Coaching Institute Enquiry & Admission Management CRM**

EnquiryFlow is a full-stack web application built for **Scenario 2: Coaching Institute Enquiries** of the Nippon Toyota Software Development assignment (*Scenario 1: Appliance service contracts* is excluded).

---

## Business Problem

A coaching institute with four admission counsellors records walk-in and phone course enquiries on paper or personal phones. Many enquiries are never followed up, leaving the Director without clear visibility into how many enquiries convert into admissions or which counsellor is closing effectively.

EnquiryFlow centralises enquiry registration, counsellor assignment, follow-up tracking, admission conversion, manual admission payment recording, and role-specific dashboards in one application.

> **Assignment Scope Note:** Authentication, deployment, and visual polish are not required by the official PDF. Staff login and the five-role permission model are implemented to support additional business requirements for this prototype.

---

## Main Features & Modules

- **Authentication & Role-Based Access Control:** Five distinct roles enforced server-side with DRF `TokenAuthentication` and immediate token revocation on logout or account deactivation.
- **Staff Management (Admin):** Create, edit, search, filter, activate, and deactivate staff and counsellor accounts with self-deactivation protection.
- **Course Management:** Manage coaching courses (name, code, duration, fee, active status) with deletion protection (`409 Conflict`) for courses referenced by existing enquiries or admissions.
- **Enquiry Management:** Centralised register supporting walk-in, phone, website, and referral enquiries, search and multi-filtering, and privacy-masked duplicate phone warnings (`409 POSSIBLE_DUPLICATE`).
- **Lead Assignment & Reassignment:** Counsellor-created enquiries auto-assign to their creator; Admin/Manager-created enquiries start unassigned. Admin and Admission Manager can assign or reassign leads with an audit trail (`EnquiryAssignment`), automatically transferring pending follow-ups.
- **Follow-up & Interaction Tracking:** Log parent/student calls, notes, and feedback; schedule, reschedule, and complete follow-ups across `Overdue`, `Upcoming`, `Today`, and `Completed` queues; highlight unattended leads.
- **Admission Conversion:** Explicit conversion from `Interested` to `Admission Confirmed` (`OneToOne` `Admission` record), snapshotting the course fee (`agreed_fee`), preventing duplicate conversions (`409`), and auto-cancelling remaining pending follow-ups.
- **Payments & Printable Receipts:** Record manual full and partial admission payments (Cash, UPI, Bank Transfer, Card) with atomic overpayment protection, immutable payment history, dynamic outstanding balance calculation, and clean single-page A4 printable receipts (`ReceiptModal`).
- **Role-Specific Dashboards:** Live ORM-aggregated dashboards for all five roles, separating **Confirmed Admission Value**, **Collected Payments**, and **Outstanding Fees**, plus interactive SVG charts (`PipelineBarChart`, `MonthlyTrendChart`, `CollectionDonut`).

### Five User Roles

| Role | Responsibilities |
| :--- | :--- |
| **Director** | Read-only executive dashboard, all enquiries, total admissions, conversion rate, counsellor performance, pending follow-ups, admission value, collected payments, outstanding fees, and payment ledger |
| **Admin** | Staff account and role management, course management, enquiry management, and lead assignment/reassignment |
| **Admission Manager** | Team dashboard across all four counsellors, workload monitoring, unassigned/unattended lead reassignment, and follow-up supervision |
| **Admission Counsellor (×4)** | Personal dashboard, register enquiries (auto-assigned), private access to assigned enquiries only, log interactions and feedback, manage follow-ups, and convert `Interested` enquiries to admissions |
| **Accounts Staff** | Confirmed admissions, manual full/partial payment recording, outstanding balance tracking, payment history, and printable fee receipts |

---

## Technology Stack

- **Frontend:** React 18, JavaScript, Vite 6, React Router 6, Axios, CSS
- **Backend:** Python 3.11, Django 5.2, Django REST Framework 3.16, `django-cors-headers`, `python-dotenv`
- **Database:** SQLite (`backend/db.sqlite3`, `TIME_ZONE = "Asia/Kolkata"`)
- **Authentication:** DRF built-in `TokenAuthentication`

---

## Project Architecture Overview

```text
React 18 + Vite (:5173)  ──[Axios + Authorization: Token <key>]──▶  Django 5.2 + DRF (:8000)  ──[ORM]──▶  SQLite (db.sqlite3)
```

```text
EnquiryFlow/
├── backend/
│   ├── config/                 # Django settings, root URLs, WSGI
│   ├── apps/
│   │   ├── accounts/           # Custom User (5 roles), Token auth, RBAC, seed_data
│   │   ├── courses/            # Course catalog CRUD & safe deletion
│   │   ├── enquiries/          # Enquiries, assignments, interactions, follow-ups, tests
│   │   ├── admissions/         # Admissions (fee snapshot) & immutable payment ledger
│   │   └── dashboard/          # Five read-only ORM-aggregated dashboard views
│   ├── requirements.txt
│   ├── .env.example
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/         # Shared UI, modals, ReceiptModal, SVG charts, RoleGuard
│   │   ├── context/            # AuthContext
│   │   ├── layouts/            # AppLayout (sidebar, topbar, profile menu, mobile drawer)
│   │   ├── pages/              # Login, 5 dashboards, CRM, admissions, payments, courses, staff
│   │   ├── services/           # Axios client (api.js) and endpoint wrappers (endpoints.js)
│   │   ├── styles/             # Clean Blue design tokens and global/print stylesheets
│   │   └── utils/              # Formatters and role constants
│   ├── index.html
│   ├── package.json
│   └── package-lock.json
├── documentation/
│   ├── approach-and-design.md  # Official clarifying questions, assumptions, design decisions & exclusions
│   └── system-architecture.md  # Database entities, REST API map, and frontend structure
├── .gitignore
└── README.md
```

### Core Database Models (8)
`accounts.User` · `courses.Course` · `enquiries.Enquiry` · `enquiries.EnquiryAssignment` · `enquiries.Interaction` · `enquiries.FollowUp` · `admissions.Admission` · `admissions.Payment`

---

## Installation & Setup (Windows PowerShell)

### 1. Backend Setup
```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env   # optional — local defaults are configured
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py seed_data
.venv\Scripts\python.exe manage.py runserver 8000
```

### 2. Frontend Setup (Second Terminal)
```powershell
cd frontend
npm install
npm run dev
```

### Application URLs
- **Frontend:** `http://localhost:5173/login`
- **Backend REST API:** `http://localhost:8000/api/`
- **Django Admin:** `http://localhost:8000/admin/`

### Environment Variables (`backend/.env.example`)
- `DJANGO_SECRET_KEY` — secret key (a development fallback exists for local setup; replace in production)
- `DJANGO_DEBUG` — `True` for local development (`False` in production)
- `DJANGO_ALLOWED_HOSTS` — `localhost,127.0.0.1`
- `CORS_ALLOWED_ORIGINS` — `http://localhost:5173,http://127.0.0.1:5173`

Optional frontend variable: `VITE_API_BASE_URL` (defaults to `http://localhost:8000/api`).

---

## Demo Accounts (Local Prototype Only)

Password for all seeded demo accounts: **`Demo@123`** *(local demonstration only — change or disable before any production deployment).*

| Username | Display Name | Role |
| :--- | :--- | :--- |
| `director` | Ramesh Menon | Director |
| `admin` | Priya Nair | Admin |
| `manager` | Muhammad Ameen | Admission Manager |
| `counsellor1` | Anjali Thomas | Admission Counsellor |
| `counsellor2` | Karthik Raj | Admission Counsellor |
| `counsellor3` | Sneha Verma | Admission Counsellor |
| `counsellor4` | Fahad Ali | Admission Counsellor |
| `accounts` | Meera Pillai | Accounts Staff |

---

## Execution & Check Commands

```powershell
# Start backend (from project root)
backend\.venv\Scripts\python.exe backend\manage.py runserver 8000

# Start frontend (from frontend/)
npm run dev

# Django system check & migration verification
backend\.venv\Scripts\python.exe backend\manage.py check
backend\.venv\Scripts\python.exe backend\manage.py makemigrations --check --dry-run

# Backend automated tests
backend\.venv\Scripts\python.exe backend\manage.py test apps.enquiries.tests

# Frontend production build
cd frontend
npm run build
```

---

## Official Assignment Documentation

- **[Approach, Clarifying Questions & Assumptions](documentation/approach-and-design.md)** — Scenario 2 problem summary, 12 clarifying questions with adopted assumptions, system design decisions, and deliberately excluded scope.
- **[System Architecture & API Map](documentation/system-architecture.md)** — Relational schema, REST endpoint reference, authentication flow, and frontend module overview.

---

## Repository Notes
- Target repository: `https://github.com/muhammed-ameen-dev/EnquiryFlow.git`
- `.gitignore` excludes `.venv/`, `db.sqlite3`, `.env`, `node_modules/`, `dist/`, and `__pycache__/`.
- Known prototype trade-offs (documented in `documentation/approach-and-design.md`): DRF tokens stored in `localStorage` without rotation, local fallback `DJANGO_SECRET_KEY`, `DEBUG=True` default, SQLite single-instance storage, and manual payment/receipt recording without external payment gateways or messaging integrations.
