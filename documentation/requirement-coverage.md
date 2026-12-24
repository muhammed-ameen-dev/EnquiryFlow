# EnquiryFlow — Requirement Coverage Matrix
*Verified strictly against the actual codebase (`backend/` + `frontend/`), not planning docs.*

**Status Legend:** `VERIFIED` (implemented & verified via automated/API/build checks) | `PARTIAL` (implemented, specific sub-check pending manual UI test or intentionally simplified) | `MISSING` (not implemented) | `NOT APPLICABLE` (explicitly excluded or not required).

---

## 1. Official PDF Requirements (*Business-case scenarios*, pp. 1–2)

| # | Original Requirement | Implementation / File / API | Status | Evidence | Remaining Work |
| :--- | :--- | :--- | :---: | :--- | :--- |
| P1 | Select one scenario (Scenario 2 only; no Scenario 1) | Entire repository (`EnquiryFlow`) | **VERIFIED** | Code & doc audit; zero appliance-service entities | None |
| P2 | Identify clarifying questions & adopted assumptions | `documentation/approach-and-design.md`, `documentation/approach-and-assumptions.md` | **VERIFIED** | 12 documented questions & working assumptions | None |
| P3 | Working prototype replacing paper/personal-phone enquiry tracking | `backend/apps/enquiries/`, `frontend/src/pages/EnquiriesPage.jsx`, `EnquiryDetailPage.jsx` | **VERIFIED** | `manage.py test` (`7/7`), live HTTP (`19/19` + `8/8`), `npm run build` (`117` modules) | Manual browser click-through pending |
| P4 | Sample data created by candidate (none provided in PDF) | `backend/apps/accounts/management/commands/seed_data.py` | **VERIFIED** | Idempotent seed: `8` users, `6` courses, `24` enquiries, `6` admissions, `5` payments | None |
| P5 | Four admission counsellors | `seed_data.py` (`counsellor1`–`counsellor4`) | **VERIFIED** | `8/8` demo logins verified over live HTTP | None |
| P6 | Walk-in and phone enquiry channels | `Enquiry.Source` (`WALK_IN`, `PHONE`, + manual `WEBSITE`, `OTHER`) | **VERIFIED** | Live HTTP & source breakdown dashboard | None |
| P7 | Prevent missed follow-ups | `FollowUp` model, `FollowUpsPage.jsx`, `overdue`/`today`/`upcoming`/`completed` buckets | **VERIFIED** | Reschedule, `completed_at`, TZ bucket queries passed | Manual browser check pending |
| P8 | Director visibility into conversion rate & counsellor performance | `DirectorDashboardView`, `DirectorDashboard.jsx` | **VERIFIED** | Live HTTP math (`25` enq, `7` adm, `28.0%`, per-counsellor table) | Manual browser check pending |
| P9 | Brief approach & design note (including exclusions) | `documentation/approach-and-design.md` | **VERIFIED** | Complete doc aligned with actual code | None |
| P10 | Authentication, deployment, visual polish required by PDF? | Explicit PDF p. 1 note: *"not required"* | **NOT APPLICABLE** | Staff auth implemented per mentor guidance, not mislabeled as PDF requirement | None |

---

## 2. Mentor-Provided Five-Role Requirements

### Role 1 — Director
| Requirement | Implementation | Status | Evidence | Remaining Work |
| :--- | :--- | :---: | :--- | :--- |
| View all enquiries & total admissions | `EnquiryViewSet`, `AdmissionViewSet`, `DirectorDashboardView` | **VERIFIED** | Live HTTP (`25` enquiries / `7` admissions in E2E run) | Manual UI check pending |
| Monitor counsellor performance & conversion rates | `_counsellor_metrics()` in `apps/dashboard/views.py`, `DirectorDashboard.jsx` | **VERIFIED** | Per-counsellor total/open/confirmed/conversion/overdue/unattended | None |
| View revenue reports (value vs. collected vs. outstanding) | `_financial_summary()`, `PaymentViewSet` (RO) | **VERIFIED** | Distinct live totals (`527k` / `348k` / `179k`) | None |
| View pending follow-ups | `DirectorDashboardView`, `FollowUpViewSet` (RO) | **VERIFIED** | Live HTTP (`pending_follow_ups`, `overdue_follow_ups`) | None |
| Read-only supervision | `IsDirector`, `EnquiryPermission`, `FollowUpPermission` | **VERIFIED** | `POST /api/courses/` & `POST /api/enquiries/` → `403` | None |

### Role 2 — Admin
| Requirement | Implementation | Status | Evidence | Remaining Work |
| :--- | :--- | :---: | :--- | :--- |
| Create/manage counsellor & staff accounts | `UserViewSet`, `UsersPage.jsx` | **VERIFIED** | Create, edit, role filter, dup rejection (`400`), self-deact block (`400`) | Manual UI check pending |
| Add & manage courses (fees, duration, status, delete) | `CourseViewSet`, `CoursesPage.jsx` | **VERIFIED** | CRUD, dup blocked (`400`), inactive blocked on new enquiry (`400`), referenced delete blocked (`409`) | None |
| Assign & reassign enquiries to counsellors | `EnquiryViewSet.assign`, `EnquiryAssignment` | **VERIFIED** | Atomic assign/reassign, history logged, pending follow-ups moved | None |
| Manage user permissions / active login access | `toggle-active`, `PATCH /api/users/{id}/` | **VERIFIED** | Deactivation immediately deletes DRF tokens (`401`) & blocks login (`403`) | Fixed-role RBAC (no dynamic permission editor) |
| View & update enquiry records | `EnquiryViewSet`, `EnquiriesPage.jsx`, `EnquiryDetailPage.jsx` | **VERIFIED** | Create, Edit Details modal, search & filters | Manual UI check pending |
| General CRM settings UI | Fixed config via `settings.py` / `.env` (e.g., `UNATTENDED_ENQUIRY_HOURS=24`) | **PARTIAL** | No in-app Settings UI page (intentional prototype simplicity) | Acceptable exclusion; documented |

### Role 3 — Admission Manager
| Requirement | Implementation | Status | Evidence | Remaining Work |
| :--- | :--- | :---: | :--- | :--- |
| Monitor all four counsellors | `ManagerDashboardView`, `CounsellorListView` | **VERIFIED** | Live workload counts (`c1`–`c4`) | None |
| Distribute enquiries & reassign unattended enquiries | `EnquiryViewSet.assign`, `?unassigned=true`, `?unattended=true` | **VERIFIED** | Live HTTP reassign + follow-up transfer | None |
| Check follow-up activities & team admission progress | `FollowUpsPage.jsx`, `ManagerDashboard.jsx` | **VERIFIED** | All 4 buckets returned `200` | Manual UI check pending |
| Exportable team reports (CSV/PDF) | On-screen team dashboard & breakdown | **PARTIAL** | Export intentionally deferred per Phase 1/2 | Optional future enhancement |

### Role 4 — Admission Counsellor (4 Accounts)
| Requirement | Implementation | Status | Evidence | Remaining Work |
| :--- | :--- | :---: | :--- | :--- |
| Four individual accounts | `counsellor1`–`counsellor4` in `seed_data.py` | **VERIFIED** | All 4 logged in/out via live HTTP | None |
| Add new enquiries (auto-assigned to creator) | `EnquiryViewSet.create` | **VERIFIED** | Verified in `manage.py test` (`7/7`) | None |
| View own assigned enquiries (backend privacy isolation) | `EnquiryViewSet.get_queryset()` | **VERIFIED** | `counsellor2` got `404` on `counsellor1` enquiry; dup warnings masked | None |
| Contact parents, record feedback & update status | `add_interaction`, `partial_update`, `EnquiryDetailPage.jsx` | **VERIFIED** | Auto `NEW→CONTACTED`, fresh lists returned, reopen `LOST` blocked (`400`) | None |
| Schedule next follow-up | `add_follow_up`, `add_interaction`, `FollowUpsPage.jsx` | **VERIFIED** | Persists & reschedules (`overdue→upcoming`) | Manual UI check pending |
| Convert `INTERESTED` enquiries to admissions | `EnquiryViewSet.convert` | **VERIFIED** | Fee snapshot, auto-cancel pending FU, dup convert blocked (`409`) | None |

### Role 5 — Accounts Staff
| Requirement | Implementation | Status | Evidence | Remaining Work |
| :--- | :--- | :---: | :--- | :--- |
| View confirmed admissions | `AdmissionViewSet`, `AdmissionsPage.jsx` | **VERIFIED** | Live HTTP (`200`), enquiries blocked (`403`) | None |
| Record manual admission payments (full & partial) | `AdmissionViewSet.record_payment` | **VERIFIED** | `PARTIAL`, `PAID`, zero rejected (`400`), overpayment rejected (`400`), post-`PAID` rejected (`400`) | None |
| Manage pending fees / outstanding balances | Computed `outstanding_balance` & `payment_status` | **VERIFIED** | Dynamic sum (`agreed_fee - SUM(payments)`) | None |
| View payment history | `PaymentViewSet`, `PaymentsPage.jsx` | **VERIFIED** | Ledger search, method & `date_from`/`date_to` filters | None |
| Generate payment receipts | `ReceiptModal.jsx` + `@media print` in `global.css` | **PARTIAL** | Component built cleanly (`116` modules); **manual `window.print()` preview pending** | Verify in Chrome |
| External payment gateway | Intentionally excluded | **NOT APPLICABLE** | Manual recording sufficient per mentor & PDF | None |

---

## 3. Interactive Browser Verification Status
- **Automated HTTP / API / Unit / Build checks:** **VERIFIED** (`7/7` Django tests, `19/19` + `8/8` live HTTP/SPA checks, `6/6` edge-case checks, `npm run build` `117` modules).
- **Interactive Chrome DOM click-through & DevTools Console check:** **PENDING** (Chrome remote debugging `DevToolsActivePort` unavailable and Playwright not installed).
