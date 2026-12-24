# EnquiryFlow — Final Project Audit Report
**Nippon Toyota Software Development Internship Assignment — Scenario 2: Coaching Institute Enquiries**

---

## Phase-by-Phase Audit Table

| Phase | Area | Status | Evidence |
| :---: | :--- | :---: | :--- |
| **1** | Requirement Analysis | **COMPLETED** | Scenario 2 exclusively addressed; PDF vs. mentor vs. assumptions separated cleanly across `documentation/approach-and-design.md`, `approach-and-assumptions.md`, and `requirements-and-assumptions.md`. *(Note: `Business-Case.pdf` was provided in chat, not stored inside the repo.)* |
| **2** | System Architecture | **COMPLETED** | `documentation/system-architecture.md` matches actual code: 5 Django domain apps, 8 models, DRF `TokenAuthentication` (*not* JWT), server-side RBAC in `apps/accounts/permissions.py`, React + Vite + Axios frontend. |
| **3** | Project Setup | **COMPLETED** | `backend/.venv` (Python 3.11.5) with 4 pinned packages (`requirements.txt`); `frontend/node_modules` with React 18/Vite 6/Axios/Router (`package.json` + lockfile); both servers running live (`:8000` & `:5173`). |
| **4** | Backend Development | **COMPLETED** | `manage.py check` (`0` issues), `makemigrations --check --dry-run` (`No changes detected`, `26` applied), `manage.py test apps.enquiries.tests` (**`7/7 OK`**, `44.526s`), `0` TODO/FIXME stubs. |
| **5** | Frontend and API Integration | **COMPLETED** | `14/14` SPA routes & `4/4` key JSX modules served HTTP `200`; CORS allows `http://localhost:5173` + `Authorization`; zero dead `<Link>` targets; `npm run build` clean (`117` modules). |
| **6** | End-to-End Integration | **COMPLETED** | Live TCP HTTP workflows passed **`19/19`** (prior run) and **`8/8`** (final day run): `ENQ-0025 → assign/reassign → interact → follow-up complete → INTERESTED → ADM-2026-0007 → fee snapshot → partial/overpay-400/full → receipt payload → Director & Manager live math → Counsellor2 404`. |
| **7** | UI/UX | **NEEDS MANUAL VERIFICATION** | Navy SaaS sidebar with inline SVG icons, avatar initials, `CollectionDonut` SVG chart, `EnquiryDetailPage` Pipeline Stepper, refined KPI cards/badges/buttons, responsive drawer, and `@media print` receipt layout (modal clip fix applied in `global.css`). Visual check & mobile/print preview still need a quick human Chrome check. |
| **8** | Testing and QA | **NEEDS MANUAL VERIFICATION** | All automated backend (`7/7`), live HTTP (`19/19`, `8/8`), edge-case (`6/6`), DB credential (`8/8`), admission balance (`6/6`), and build checks pass. Interactive Chrome click-through, `window.print()` preview, and DevTools Console inspection remain blocked (`DevToolsActivePort` absent, Playwright not installed). |
| **9** | Documentation and Submission | **COMPLETED** | All 3 official deliverables + architecture, coverage matrix, test report, README, and interview guide complete; clean local Git repo on `main` with zero secrets/generated artifacts tracked. GitHub push awaits user remote/credentials. |

---

## 1. Final Application Status
**Functional prototype complete and submission-ready**, pending only a quick manual browser visual/print check in Chrome and GitHub remote push. Both servers are running locally (`http://localhost:8000` and `http://localhost:5173`).

## 2. Features Completed
- Staff authentication using **DRF built-in `TokenAuthentication`** (instant logout & deactivation token revocation; stale-token re-login safe; no frontend-only role switcher).
- Admin user & role management (create, edit, role filter, activate/deactivate, self-protection, open-enquiry warning, duplicate username/email checks).
- Course management (CRUD, active/inactive toggle, `409` delete protection when referenced, inactive courses rejected on new enquiries).
- Enquiry register (create, edit modal, search, multi-filters, URL query-param sync, privacy-masked `409 POSSIBLE_DUPLICATE` warning + explicit override).
- Manual assignment & reassignment (`EnquiryAssignment` audit trail, atomic `PENDING` follow-up transfer, blocked post-admission).
- Contact interactions, parent feedback, and follow-up management (`overdue`, `today`, `upcoming`, `completed` buckets in `Asia/Kolkata`, reschedule, `completed_at`).
- Explicit `INTERESTED → Admission Confirmed` conversion (`OneToOne` `Admission`, `agreed_fee` snapshot, auto-cancels pending follow-ups, `409` duplicate block).
- Immutable manual payment ledger (partial/full payments, `select_for_update()` overpayment/zero/post-`PAID` guards, search/method/`date_from`/`date_to` filters).
- Printable payment receipts (`ReceiptModal.jsx` + `@media print`, accessible from `Admissions`, `Payment History`, and `AccountsDashboard`).
- Five live ORM-aggregated dashboards strictly separating **Admission Value**, **Collected Payments**, and **Outstanding Fees**.

## 3. All Five Roles (8 Seeded Demo Accounts)
Password for all demo accounts (local prototype only): **`Demo@123`**
- **Director (`director`):** Read-only executive KPIs, `CollectionDonut`, sources, pipeline, counsellor performance, payment ledger (`403` on writes).
- **Admin (`admin`):** Users, roles, courses, enquiry CRUD, assign & reassign.
- **Admission Manager (`manager`):** Team dashboard across all 4 counsellors, assign/reassign, unattended & overdue monitoring.
- **Admission Counsellor (`counsellor1`–`counsellor4`):** Own dashboard, auto-assigned enquiries on create, private scoped records (`404` on other counsellors' IDs), interactions, follow-ups, conversion.
- **Accounts Staff (`accounts`):** Accounts dashboard, confirmed admissions, manual payments, payment history, printable receipts (`403` on enquiries).

## 4. Database Summary (`backend/db.sqlite3`)
Verified directly via Django ORM:
- **`accounts.User`:** `8` (all active, all passwords match `Demo@123`, all `5` roles present)
- **`courses.Course`:** `6` (`5` active, `1` inactive)
- **`enquiries.Enquiry`:** `24` (all `7` statuses & all `4` sources present)
- **`enquiries.EnquiryAssignment`:** `22`
- **`enquiries.Interaction`:** `11`
- **`enquiries.FollowUp`:** `9`
- **`admissions.Admission`:** `6` (`2` unpaid, `2` partial, `2` paid; `agreed_fee` sum = **`402000.00`**)
- **`admissions.Payment`:** `5` (`amount` sum = **`223000.00`**; outstanding = **`179000.00`**)

## 5. Backend Testing Results
- `manage.py check`: **PASS** (`0` issues)
- `manage.py makemigrations --check --dry-run`: **PASS** (`No changes detected`)
- `manage.py seed_data`: **PASS** (idempotent)
- `manage.py test apps.enquiries.tests`: **PASS** (`7/7`, `44.526s`)
- Targeted edge-case audit: **PASS** (`6/6`)

## 6. Frontend Build Results
- `npm.cmd run build`: **PASS** (`117` modules transformed, clean production bundle)
- Live Vite checks: **PASS** (`14/14` SPA routes & key JSX modules return HTTP `200`)
- Zero `TODO`/`FIXME`/`console.log`/empty click handlers across `frontend/src/`.

## 7. End-to-End Testing Results
- Live TCP HTTP full workflow suites: **`19/19 PASS`** (Phase 5) and **`8/8 PASS`** (Final Day).
- Seeded admission balance math (`agreed_fee - total_paid == outstanding_balance`): **`6/6 math_ok=True`**.
- Interactive Chrome click-through & `window.print()` preview: **NEEDS MANUAL VERIFICATION** (`DevToolsActivePort` absent, Playwright not installed).

## 8. UI/UX Status
Consistent modern light SaaS CRM theme with navy sidebar, inline SVG icons, avatar initials chip, `CollectionDonut` chart, `EnquiryDetailPage` Pipeline Stepper, bordered status badges, card hover polish, responsive drawer, and hardened `@media print` receipt CSS. Visual/mobile/print preview verification pending manually in Chrome.

## 9. Documentation Status
- **Primary submission deliverables:**
  - [README.md](../README.md)
  - [approach-and-design.md](approach-and-design.md) *(official PDF brief approach, clarifying questions, assumptions & exclusions)*
  - [requirement-coverage.md](requirement-coverage.md) *(PDF + 5-role mentor matrix)*
  - [system-architecture.md](system-architecture.md)
  - [test-report.md](test-report.md)
  - [interview-guide.md](interview-guide.md) *(includes honest DRF Token vs. JWT note)*
  - [final_project_audit_report.md](final_project_audit_report.md) *(this report)*
- **Preserved earlier planning/draft notes:** `requirements-and-assumptions.md`, `approach-and-design-note.md`, `approach-and-assumptions.md`.

## 10. Git Status
Branch **`main`**, zero excluded/secret files tracked (`.venv/`, `db.sqlite3`, `.env`, `node_modules/`, `dist/`, `__pycache__/` all ignored). Final commit includes the `@media print` clipping fix, `requirement-coverage.md` sync, and this audit report.

## 11. GitHub Push Status
**Not pushed** — no GitHub remote is configured (`git remote -v` empty). To push to **`coaching-institute-crm`**:
```powershell
git remote add origin https://github.com/<your-username>/coaching-institute-crm.git
git push -u origin main
```

## 12. Remaining Issues & Limitations
- **Manual browser check pending:** Click through `http://localhost:5173/login`, open an enquiry stepper, test `Receipt → Print Receipt`, resize for mobile drawer, and inspect DevTools Console/Network.
- **Known prototype trade-offs (documented):** `localStorage` DRF tokens without expiry rotation, insecure local fallback `SECRET_KEY`, `DEBUG=True` default, hardcoded demo password `Demo@123`, SQLite single-instance storage, and Python-side normalized phone scan for duplicate detection.
- **Minor UX note:** `CoursesPage.jsx` uses native `window.confirm()` for unreferenced course deletion (functional and safe; backend also guards referenced courses with `409`).

## 13. Exact Application Startup Commands
```powershell
# Terminal 1 — Backend (http://localhost:8000)
backend\.venv\Scripts\python.exe backend\manage.py runserver 8000

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend; npm run dev
```

## 14. Final Interview Explanation
> *"For Scenario 2, I built **EnquiryFlow**, a coaching-institute enquiry and admission CRM with **Django REST Framework, React (Vite), and SQLite**. It replaces paper slips and personal phone notes used by four admission counsellors with a centralised pipeline (`New → Contacted → Follow-up Required → Interested → Admission Confirmed`). Server-side DRF `TokenAuthentication` and queryset isolation enforce five roles: Director (read-only KPIs), Admin (users, courses, assignments), Admission Manager (team supervision & unattended leads), four individual Counsellors (own leads only), and Accounts Staff (partial/full manual payments & printable receipts). Admissions snapshot `agreed_fee` at conversion time, payments run inside `transaction.atomic()` with `select_for_update()` to prevent overpayments, and dashboards strictly separate **Admission Value**, **Collected Payments**, and **Outstanding Fees**."*
