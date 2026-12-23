# EnquiryFlow — Coaching Institute Enquiry & Admission CRM

A full-stack CRM prototype built for **Nippon Toyota's Software Development Internship Assignment** (**Scenario 2: Coaching Institute Enquiries**).

---

## Business Problem & Selected Scenario

- **Selected Scenario:** **Scenario 2 — Coaching Institute Enquiries** (*Scenario 1 is excluded*).
- **Problem:** A coaching institute has four admission counsellors who record walk-in and phone enquiries on paper or personal phones. Many enquiries are never followed up, leaving the Director unable to tell how many enquiries become admissions or which counsellor is closing well.
- **Note on PDF scope:** Authentication, deployment, and visual polish are *not* required by the official PDF. Staff login and five-role access control are implemented based on additional mentor guidance.

## Objectives
1. Centralise walk-in, phone, website, and referral enquiries.
2. Assign enquiries manually to four counsellors and reassign unattended leads.
3. Track interactions, parent feedback, and upcoming/overdue follow-ups.
4. Separate `Interested` leads from confirmed admissions with fee snapshots.
5. Record manual full/partial payments, prevent overpayment, and generate printable receipts.
6. Give management accurate, live database-derived dashboards.

## Main Features & Five Roles
- **Director (Read-Only):** Executive dashboard, all enquiries, total admissions, conversion rate, counsellor performance, distinct admission value / collected payments / outstanding fees, payment ledger.
- **Admin:** User & role management (activate/deactivate + token revocation), course CRUD (`409` delete protection), enquiry CRUD, assign & reassign.
- **Admission Manager:** Team dashboard across all four counsellors, workload & unattended lead visibility, assign & reassign, follow-up monitoring.
- **Admission Counsellor (×4):** Own dashboard, add enquiries (auto-assigned), private scoped enquiry view, interactions & feedback, follow-up scheduling/rescheduling, admission conversion.
- **Accounts Staff:** Confirmed admissions, manual full/partial payment recording (overpayment blocked), outstanding balances, payment history with date/method/search filters, printable payment receipts.

## Technology Stack
- **Frontend:** React 18, JavaScript, Vite 6, React Router 6, Axios, Plain CSS
- **Backend:** Python 3.11, Django 5.2, Django REST Framework 3.16, `django-cors-headers`, `python-dotenv`
- **Database:** SQLite (`backend/db.sqlite3`, `TIME_ZONE = "Asia/Kolkata"`)
- **Authentication:** DRF built-in `TokenAuthentication` *(note: opaque DB token, **not JWT**)* + server-side RBAC

---

## Project Structure

```text
EnquiryFlow/
├── backend/
│   ├── config/                # settings.py, urls.py, wsgi.py
│   ├── apps/
│   │   ├── accounts/          # Custom User, Token auth, RBAC, seed_data
│   │   ├── courses/           # Course CRUD & safe deletion
│   │   ├── enquiries/         # Enquiries, assignments, interactions, follow-ups, tests
│   │   ├── admissions/        # Admissions (fee snapshot) & immutable payment ledger
│   │   └── dashboard/         # 5 read-only ORM-aggregated dashboards
│   ├── requirements.txt
│   ├── .env.example
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/        # StatCard, StatusBadge, Modal, ReceiptModal, ProgressBar, AlertBanner, RoleGuard
│   │   ├── context/           # AuthContext
│   │   ├── layouts/           # AppLayout (sidebar + topbar)
│   │   ├── pages/             # Login, 5 dashboards, CRM & finance pages
│   │   ├── services/          # api.js, endpoints.js
│   │   ├── styles/            # tokens.css, global.css (@media print)
│   │   └── utils/             # formatters.js
│   ├── package.json
│   └── package-lock.json
├── documentation/
│   ├── approach-and-design.md          # Official PDF brief approach & design note
│   ├── requirement-coverage.md         # PDF + mentor coverage matrix
│   ├── interview-guide.md              # Technical interview prep & Q&As
│   ├── approach-and-assumptions.md     # Consolidated assumptions & exclusions
│   ├── system-architecture.md          # Detailed architecture & API map
│   ├── requirements-and-assumptions.md # Phase 1 detailed draft
│   ├── test-report.md                  # Consolidated final QA & test report
│   └── approach-and-design-note.md     # Prior design note draft
└── README.md
```

## Database Overview (8 Relational Models)
`accounts.User` (custom `AbstractUser` + `TextChoices` role) · `courses.Course` · `enquiries.Enquiry` · `enquiries.EnquiryAssignment` · `enquiries.Interaction` · `enquiries.FollowUp` · `admissions.Admission` (`OneToOne`, `agreed_fee` snapshot) · `admissions.Payment` (immutable ledger).

---

## Local Installation & Setup (Windows PowerShell)

### 1. Backend Setup
```powershell
cd backend
py -3.11 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env   # optional — defaults work for local dev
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
- **Frontend UI:** `http://localhost:5173` (Login: `http://localhost:5173/login`)
- **Backend REST API:** `http://localhost:8000/api/`
- **Django Admin:** `http://localhost:8000/admin/`

### Environment Configuration (`backend/.env.example`)
- `DJANGO_SECRET_KEY` — set a random secret for production (fallback dev key exists locally)
- `DJANGO_DEBUG` — `True` for local dev (`False` in production)
- `DJANGO_ALLOWED_HOSTS` — `localhost,127.0.0.1`
- `CORS_ALLOWED_ORIGINS` — `http://localhost:5173,http://127.0.0.1:5173`

*(Frontend optional env: `VITE_API_BASE_URL`, defaults to `http://localhost:8000/api`.)*

---

## Seeded Demo Accounts (Local Prototype Only)
Password for all seeded demo accounts: **`Demo@123`** *(change or disable before any real deployment)*

| Username | Role | Access Scope |
| :--- | :--- | :--- |
| `director` | Director | Read-only executive metrics, counsellor performance, payment ledger |
| `admin` | Admin | Users, roles, courses, enquiries, assign & reassign |
| `manager` | Admission Manager | Team enquiries, follow-ups, assign & reassign unattended leads |
| `counsellor1`–`counsellor4` | Admission Counsellor | Anjali Thomas, Karthik Raj, Sneha Verma, Fahad Ali (own leads only) |
| `accounts` | Accounts Staff | Confirmed admissions, manual payments, history & receipts |

---

## Testing & Verification Commands
```powershell
# Django system checks & migrations
backend\.venv\Scripts\python.exe backend\manage.py check
backend\.venv\Scripts\python.exe backend\manage.py makemigrations --check --dry-run

# Backend automated API tests (7/7 PASS)
backend\.venv\Scripts\python.exe backend\manage.py test apps.enquiries.tests

# Frontend production build (117 modules, 1.40s, 0 errors — PASS)
cd frontend
npm run build
```

**Verification Status:**
- **Automated backend/API/HTTP/SPA/build checks:** **PASS** (`7/7` Django tests, `19/19` live HTTP/SPA/RBAC checks, `6/6` edge-case checks, `8/8` DB credential checks, all `6` admission balance checks, `npm run build` OK). See [test-report.md](documentation/test-report.md).
- **Interactive Chrome browser click-through & print preview:** **BLOCKED / PENDING MANUAL** (Chrome remote debugging and Playwright were unavailable in this environment). Test manually at `http://localhost:5173/login` before final submission.

---

## GitHub Repository Preparation
Target repository name: **`coaching-institute-crm`** (local branch `main`, **no remote configured yet**).

```powershell
git remote add origin https://github.com/<your-username>/coaching-institute-crm.git
git push -u origin main
```

`.gitignore` excludes `.venv/`, `db.sqlite3`, `.env`, `node_modules/`, `dist/`, and `__pycache__/`.

---

## Known Limitations
- DRF tokens are stored in `localStorage` without automatic expiry rotation (suitable for local prototype; logout/deactivation revokes immediately server-side).
- Hardcoded demo password (`Demo@123`) and insecure fallback `SECRET_KEY` exist for zero-friction local setup — **must** be replaced for production.
- SQLite is intended for single-instance local use.
- Python-side normalized phone scan works cleanly at prototype scale but should use an indexed DB column at high volume.

## Future Improvements
- PostgreSQL, HTTPS, `DJANGO_DEBUG=False`, env-only secret key, and `HttpOnly` cookie/rotated auth.
- Automated WhatsApp/SMS/email follow-up reminders.
- CSV report exports & server-generated PDF receipts.
- Scholarship/discount handling and batch/academic-year tagging if required.
