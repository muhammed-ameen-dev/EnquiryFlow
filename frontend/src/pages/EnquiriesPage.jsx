import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { coursesAPI, enquiriesAPI, usersAPI } from "../services/endpoints";
import {
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  formatDate,
  formatDateTime,
  getApiErrorMessage,
} from "../utils/formatters";

const EMPTY_FORM = {
  student_name: "",
  parent_name: "",
  phone: "",
  email: "",
  course: "",
  source: "WALK_IN",
  remarks: "",
};

export default function EnquiriesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canCreate = ["ADMIN", "ADMISSION_MANAGER", "COUNSELLOR"].includes(user.role);
  const canAssign = ["ADMIN", "ADMISSION_MANAGER"].includes(user.role);

  const [enquiries, setEnquiries] = useState([]);
  const [courses, setCourses] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [sourceFilter, setSourceFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [counsellorFilter, setCounsellorFilter] = useState(
    searchParams.get("assigned_counsellor") || ""
  );
  const [unassignedOnly, setUnassignedOnly] = useState(
    searchParams.get("unassigned") === "true"
  );
  const [unattendedOnly, setUnattendedOnly] = useState(
    searchParams.get("unattended") === "true"
  );

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [dupMatches, setDupMatches] = useState(null);
  const [saving, setSaving] = useState(false);

  // Assign modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignCounsellorId, setAssignCounsellorId] = useState("");
  const [assignReason, setAssignReason] = useState("");
  const [assignError, setAssignError] = useState("");

  const loadEnquiries = () => {
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (statusFilter) params.status = statusFilter;
    if (sourceFilter) params.source = sourceFilter;
    if (courseFilter) params.course = courseFilter;
    if (counsellorFilter) params.assigned_counsellor = counsellorFilter;
    if (unassignedOnly) params.unassigned = "true";
    if (unattendedOnly) params.unattended = "true";

    enquiriesAPI
      .list(params)
      .then((res) => {
        setEnquiries(res.data);
        setError("");
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    coursesAPI.list().then((res) => setCourses(res.data)).catch(() => {});
    if (canAssign) {
      usersAPI.counsellors().then((res) => setCounsellors(res.data)).catch(() => {});
    }
  }, [canAssign]);

  useEffect(() => {
    const timer = setTimeout(loadEnquiries, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, sourceFilter, courseFilter, counsellorFilter, unassignedOnly, unattendedOnly]);

  // Sync URL query params when clicking sidebar/dashboard links without remounting.
  useEffect(() => {
    setStatusFilter(searchParams.get("status") || "");
    setCounsellorFilter(searchParams.get("assigned_counsellor") || "");
    setUnassignedOnly(searchParams.get("unassigned") === "true");
    setUnattendedOnly(searchParams.get("unattended") === "true");
    if (searchParams.get("new") === "true" && canCreate) {
      const active = courses.filter((c) => c.is_active);
      setForm({ ...EMPTY_FORM, course: active[0]?.id || "" });
      setFormError("");
      setDupMatches(null);
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, courses.length]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setSourceFilter("");
    setCourseFilter("");
    setCounsellorFilter("");
    setUnassignedOnly(false);
    setUnattendedOnly(false);
  };

  const activeCourses = courses.filter((c) => c.is_active);

  const openCreateModal = () => {
    setForm({ ...EMPTY_FORM, course: activeCourses[0]?.id || "" });
    setFormError("");
    setDupMatches(null);
    setCreateOpen(true);
  };

  const handleCreate = async (confirmDuplicate = false) => {
    setFormError("");
    if (!form.student_name.trim()) {
      setFormError("Student name is required.");
      return;
    }
    if (!form.phone.trim()) {
      setFormError("Contact phone number is required.");
      return;
    }
    if (!form.course) {
      setFormError("Please select an interested course.");
      return;
    }
    setSaving(true);
    try {
      await enquiriesAPI.create({
        ...form,
        course: Number(form.course),
        confirm_duplicate: confirmDuplicate,
      });
      setCreateOpen(false);
      setDupMatches(null);
      setNotice("Enquiry registered successfully.");
      loadEnquiries();
      if (canAssign) {
        usersAPI.counsellors().then((res) => setCounsellors(res.data)).catch(() => {});
      }
    } catch (err) {
      if (err?.response?.status === 409 && err?.response?.data?.code === "POSSIBLE_DUPLICATE") {
        setDupMatches(err.response.data.matches);
        setFormError(err.response.data.detail);
      } else {
        setFormError(getApiErrorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const openAssignModal = (enq) => {
    setAssignTarget(enq);
    setAssignCounsellorId(enq.assigned_counsellor || "");
    setAssignReason("");
    setAssignError("");
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setAssignError("");
    setSaving(true);
    try {
      await enquiriesAPI.assign(assignTarget.id, {
        counsellor_id: Number(assignCounsellorId),
        reason: assignReason,
      });
      setAssignTarget(null);
      setNotice("Enquiry assignment updated.");
      loadEnquiries();
      usersAPI.counsellors().then((res) => setCounsellors(res.data)).catch(() => {});
    } catch (err) {
      setAssignError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user.role === "COUNSELLOR" ? "My Enquiries" : "Enquiries"}
          </h1>
          <p className="page-subtitle">
            {user.role === "COUNSELLOR"
              ? "Enquiries assigned to you. New enquiries you create are auto-assigned to you."
              : "Centralised enquiry register with search, filters, unattended alerts, and manual assignment."}
          </p>
        </div>
        {canCreate && (
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            + Add Enquiry
          </button>
        )}
      </div>

      <AlertBanner type="success" message={notice} onClose={() => setNotice("")} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      <div className="card">
        <div className="filter-bar">
          <input
            className="input"
            style={{ minWidth: 220, flex: 1 }}
            placeholder="Search student, parent, phone, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="">All Sources</option>
            {ENQUIRY_SOURCES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {canAssign && (
            <>
              <select
                className="select"
                value={counsellorFilter}
                onChange={(e) => setCounsellorFilter(e.target.value)}
              >
                <option value="">All Counsellors</option>
                {counsellors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.open_enquiries} open)
                  </option>
                ))}
              </select>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={unassignedOnly}
                  onChange={(e) => setUnassignedOnly(e.target.checked)}
                />
                Unassigned
              </label>
            </>
          )}
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={unattendedOnly}
              onChange={(e) => setUnattendedOnly(e.target.checked)}
            />
            Unattended
          </label>
          {(search || statusFilter || sourceFilter || courseFilter || counsellorFilter || unassignedOnly || unattendedOnly) && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Clear filters
            </button>
          )}
          <span
            className="tabular"
            style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600 }}
          >
            {loading ? "…" : `${enquiries.length} result${enquiries.length === 1 ? "" : "s"}`}
          </span>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading enquiries...</div>
          ) : enquiries.length === 0 ? (
            <div className="empty-state">No enquiries match the selected filters.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student &amp; Parent</th>
                  <th>Contact</th>
                  <th>Course</th>
                  <th>Source</th>
                  <th>Counsellor</th>
                  <th>Status</th>
                  <th>Next Follow-up</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enq) => (
                  <tr key={enq.id}>
                    <td>
                      <Link to={`/enquiries/${enq.id}`}>
                        <strong>{enq.enquiry_code}</strong>
                      </Link>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        {formatDate(enq.enquiry_date)}
                      </div>
                    </td>
                    <td>
                      <Link to={`/enquiries/${enq.id}`} style={{ fontWeight: 600 }}>
                        {enq.student_name}
                      </Link>
                      {enq.parent_name && (
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          Parent: {enq.parent_name}
                        </div>
                      )}
                      {enq.is_unattended && (
                        <span className="badge badge-danger" style={{ marginTop: 4 }}>
                          Unattended
                        </span>
                      )}
                    </td>
                    <td className="tabular">{enq.phone}</td>
                    <td>{enq.course_name}</td>
                    <td>{enq.source_display}</td>
                    <td>
                      {enq.assigned_counsellor_name ? (
                        enq.assigned_counsellor_name
                      ) : (
                        <span className="badge badge-warning">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge value={enq.status} label={enq.status_display} />
                    </td>
                    <td style={{ fontSize: 12.5 }}>
                      {enq.next_follow_up ? (
                        <div>
                          {formatDateTime(enq.next_follow_up.scheduled_for)}
                          {enq.next_follow_up.is_overdue && (
                            <div>
                              <StatusBadge value="OVERDUE" />
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>None</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Link to={`/enquiries/${enq.id}`} className="btn btn-secondary btn-sm">
                          Open
                        </Link>
                        {canAssign && enq.status !== "ADMISSION_CONFIRMED" && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openAssignModal(enq)}
                          >
                            {enq.assigned_counsellor ? "Reassign" : "Assign"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Enquiry Modal */}
      <Modal
        open={createOpen}
        title="Register New Enquiry"
        onClose={() => setCreateOpen(false)}
        footer={
          dupMatches ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setDupMatches(null)}>
                Edit Details
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => handleCreate(true)}
              >
                {saving ? "Saving..." : "Confirm & Create Anyway"}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => handleCreate(false)}
              >
                {saving ? "Saving..." : "Save Enquiry"}
              </button>
            </>
          )
        }
      >
        <AlertBanner type={dupMatches ? "warning" : "error"} message={formError} />

        {dupMatches && (
          <div className="timeline" style={{ marginBottom: 14 }}>
            {dupMatches.map((m, idx) => (
              <div className="timeline-item" key={m.id || `restricted-${idx}`}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>
                    {m.enquiry_code} — {m.student_name}
                  </strong>
                  <StatusBadge value={m.status} label={m.status_display} />
                </div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                  {m.phone} • {m.course_name} • Owner: {m.assigned_counsellor_name}
                </div>
                {m.can_view !== false && m.id ? (
                  <Link to={`/enquiries/${m.id}`} style={{ fontSize: 12.5 }}>
                    View existing enquiry →
                  </Link>
                ) : (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                    Managed by another counsellor. Contact Admission Manager to coordinate.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="form-grid">
          <div className="form-field">
            <label className="form-label">Student Name *</label>
            <input
              className="input"
              value={form.student_name}
              onChange={(e) => setForm({ ...form, student_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Parent / Guardian Name</label>
            <input
              className="input"
              value={form.parent_name}
              onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Phone Number *</label>
            <input
              className="input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. 9847012345"
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Email</label>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Interested Course *</label>
            <select
              className="select"
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              required
            >
              <option value="">Select active course</option>
              {activeCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Enquiry Source *</label>
            <select
              className="select"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
            >
              {ENQUIRY_SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Initial Remarks</label>
            <textarea
              className="textarea"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Key notes from the walk-in or phone call..."
            />
          </div>
        </div>
        {user.role === "COUNSELLOR" ? (
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 10 }}>
            This enquiry will be automatically assigned to you.
          </div>
        ) : (
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 10 }}>
            This enquiry will start as <strong>Unassigned</strong> until assigned to a counsellor.
          </div>
        )}
      </Modal>

      {/* Assign / Reassign Modal */}
      <Modal
        open={Boolean(assignTarget)}
        title={
          assignTarget
            ? `${assignTarget.assigned_counsellor ? "Reassign" : "Assign"} ${assignTarget.enquiry_code}`
            : "Assign Enquiry"
        }
        onClose={() => setAssignTarget(null)}
        maxWidth={460}
      >
        <form onSubmit={handleAssign}>
          <AlertBanner type="error" message={assignError} />
          <div className="form-field" style={{ marginBottom: 14 }}>
            <label className="form-label">Select Active Counsellor *</label>
            <select
              className="select"
              value={assignCounsellorId}
              onChange={(e) => setAssignCounsellorId(e.target.value)}
              required
            >
              <option value="">Choose counsellor...</option>
              {counsellors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.open_enquiries} open / {c.total_enquiries} total)
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Reason (optional)</label>
            <input
              className="input"
              value={assignReason}
              onChange={(e) => setAssignReason(e.target.value)}
              placeholder="e.g. Balancing workload / unattended follow-up"
            />
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 14 }}>
            Any pending follow-ups for this enquiry will automatically move to the selected counsellor.
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setAssignTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Assignment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
