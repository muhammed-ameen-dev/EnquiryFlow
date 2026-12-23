# EnquiryFlow — Coaching Institute Enquiry & Admission CRM

A full-stack CRM prototype built for **Nippon Toyota's Software Development Internship Assignment** (**Scenario 2: Coaching Institute Enquiries**).

It replaces paper slips and personal phone notes with a centralised enquiry pipeline, manual counsellor assignment/reassignment, follow-up & overdue tracking, admission conversion, manual fee payment records, and five role-specific dashboards.

---

## Tech Stack

- **Backend:** Python 3.11, Django 5.2, Django REST Framework 3.16, `django-cors-headers`, `python-dotenv`
- **Frontend:** React 18, JavaScript, Vite 6, React Router 6, Axios, Plain CSS
- **Database:** SQLite (`backend/db.sqlite3`)
- **Authentication:** DRF Token Authentication + server-side Role-Based Access Control (RBAC)

---

## Project Structure

```text
EnquiryFlow/
├── backend/
│   ├── config/                # Django settings, URL routing, WSGI
│   ├── apps/
│   │   ├── accounts/          # Custom User model, auth APIs, RBAC, seed_data command
│   │   ├── courses/           # Course catalog & CRUD (safe delete protection)
│   │   ├── enquiries/         # Enquiries, assignments, interactions, follow-ups, tests
│   │   ├── admissions/        # Admissions (fee snapshot) & immutable payment ledger
│   │   └── dashboard/         # Read-only ORM-aggregated role dashboards
│   ├── requirements.txt
│   ├── .env.example
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/        # Reusable StatCard, StatusBadge, Modal, ProgressBar, etc.
│   │   ├── context/           # AuthContext
│   │   ├── layouts/           # Shared Sidebar + Topbar layout
│   │   ├── pages/             # Login, 5 role dashboards, CRM & finance pages
│   │   ├── services/          # Axios client + endpoint wrappers
│   │   ├── styles/            # Design tokens & global CSS
│   │   └── utils/             # Formatters & constants
│   └── package.json
├── documentation/
│   ├── requirements-and-assumptions.md
│   └── approach-and-design-note.md
└── README.md
```

---

## Local Setup & Run Instructions (Windows PowerShell)

### 1. Backend Setup

```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py seed_data
.venv\Scripts\python.exe manage.py runserver 8000
```

*(Optional)* Copy `backend/.env.example` to `backend/.env` to customize `DJANGO_SECRET_KEY`, `DEBUG`, or `CORS_ALLOWED_ORIGINS`.

### 2. Frontend Setup

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Seeded Demo Accounts

Password for all seeded demo accounts: **`Demo@123`**

| Username | Role | Access Scope |
| :--- | :--- | :--- |
| `director` | Director | Read-only executive metrics, counsellor performance, payment ledger |
| `admin` | Admin | Users, roles, courses, enquiries, assign & reassign |
| `manager` | Admission Manager | Team enquiries, follow-ups, assign & reassign unattended leads |
| `counsellor1` | Admission Counsellor | Anjali Thomas — own assigned enquiries & follow-ups |
| `counsellor2` | Admission Counsellor | Karthik Raj — own assigned enquiries & follow-ups |
| `counsellor3` | Admission Counsellor | Sneha Verma — own assigned enquiries & follow-ups |
| `counsellor4` | Admission Counsellor | Fahad Ali — own assigned enquiries & follow-ups |
| `accounts` | Accounts Staff | Confirmed admissions, manual payment recording & history |

---

## Running Automated Tests & Frontend Build

```powershell
# Backend API & business-rule tests
backend\.venv\Scripts\python.exe backend\manage.py test apps.enquiries.tests

# Frontend production build check
cd frontend
npm run build
```

---

## Verification Status

### Automated Checks (Verified & Passing)
- **Django checks & migrations:** `0` issues, `No changes detected`, `26` migrations applied.
- **Django API test suite (`manage.py test apps.enquiries.tests`):** `7/7` passed.
- **Live HTTP/SPA/CORS/RBAC/Workflow suite** (against running `:8000` & `:5173`): `19/19` passed.
- **Phase 6 targeted edge-case checks** (reopen `LOST` RBAC, post-admission follow-up block, reschedule + `completed_at`, deactivate warning, duplicate username/email): `6/6` passed.
- **Frontend production build (`npm run build`):** Built cleanly in `1.37s` (`0` errors).

### Manual Checks (Pending)
- **Interactive Chrome browser click-through & live DevTools console inspection:** Not executed automatically in this environment (Chrome remote debugging and Playwright were unavailable). Test manually at `http://localhost:5173/login` across all 8 demo accounts before final submission.

---

## Core Assignment Deliverables

1. **Working Prototype:** Full Django + React CRM in this repository with idempotent seeded sample data (`seed_data`) and printable payment receipts (`ReceiptModal`).
2. **Approach, Clarifying Questions & Assumptions:** [approach-and-assumptions.md](documentation/approach-and-assumptions.md) *(and detailed draft [requirements-and-assumptions.md](documentation/requirements-and-assumptions.md) / [approach-and-design-note.md](documentation/approach-and-design-note.md))*
3. **System Architecture:** [system-architecture.md](documentation/system-architecture.md)
4. **Interview Preparation Guide:** [interview-guide.md](documentation/interview-guide.md)

---

## GitHub Submission Steps

Target repository name: **`coaching-institute-crm`**

This folder is initialized locally on branch `main` (no remote or push configured yet). To publish to GitHub:

```powershell
# 1. Create an empty repository named "coaching-institute-crm" on GitHub (do NOT add README/.gitignore).
# 2. Link remote and push:
git remote add origin https://github.com/<your-username>/coaching-institute-crm.git
git push -u origin main
```

`.gitignore` excludes `backend/.venv/`, `backend/db.sqlite3`, `backend/.env`, `frontend/node_modules/`, `frontend/dist/`, and `__pycache__/`. Anyone cloning the repo can reproduce the exact demo dataset with `migrate` followed by `seed_data`.

---

## Known Limitations (Local Prototype)

- Authentication uses DRF tokens stored in `localStorage` without automatic token expiry (logout and account deactivation immediately revoke tokens server-side).
- SQLite is used for local prototype simplicity.
- Optional features (PDF receipts, CSV export, SMS/WhatsApp reminders, live payment gateway, multi-branch) are deliberately excluded as documented in the Approach & Design Note.
