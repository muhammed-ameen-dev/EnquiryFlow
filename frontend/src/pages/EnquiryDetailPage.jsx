import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { coursesAPI, enquiriesAPI, followUpsAPI, usersAPI } from "../services/endpoints";
import {
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  FOLLOW_UP_MODES,
  INTERACTION_CHANNELS,
  formatDate,
  formatDateTime,
  formatINR,
  getApiErrorMessage,
} from "../utils/formatters";

const TRANSITION_OPTIONS = {
  NEW: ["CONTACTED", "FOLLOW_UP_REQUIRED", "INTERESTED", "NOT_INTERESTED", "LOST"],
  CONTACTED: ["FOLLOW_UP_REQUIRED", "INTERESTED", "NOT_INTERESTED", "LOST"],
  FOLLOW_UP_REQUIRED: ["CONTACTED", "INTERESTED", "NOT_INTERESTED", "LOST"],
  INTERESTED: ["FOLLOW_UP_REQUIRED", "NOT_INTERESTED", "LOST"],
  NOT_INTERESTED: ["CONTACTED", "FOLLOW_UP_REQUIRED"],
  LOST: ["CONTACTED", "FOLLOW_UP_REQUIRED"],
  ADMISSION_CONFIRMED: [],
};

export default function EnquiryDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isReadOnly = user.role === "DIRECTOR";
  const canAssign = ["ADMIN", "ADMISSION_MANAGER"].includes(user.role);

  const [enquiry, setEnquiry] = useState(null);
  const [courses, setCourses] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // Modals
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    student_name: "",
    parent_name: "",
    phone: "",
    email: "",
    course: "",
    source: "WALK_IN",
    remarks: "",
  });
  const [statusModal, setStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [assignModal, setAssignModal] = useState(false);
  const [assignCounsellorId, setAssignCounsellorId] = useState("");
  const [assignReason, setAssignReason] = useState("");
  const [interactionModal, setInteractionModal] = useState(false);
  const [intForm, setIntForm] = useState({
    channel: "CALL",
    notes: "",
    customer_feedback: "",
    new_status: "",
    next_follow_up_at: "",
    next_follow_up_mode: "CALL",
    next_follow_up_purpose: "",
  });
  const [fuModal, setFuModal] = useState(false);
  const [fuForm, setFuForm] = useState({
    scheduled_for: "",
    mode: "CALL",
    purpose: "",
  });
  const [convertModal, setConvertModal] = useState(false);
  const [convertNotes, setConvertNotes] = useState("");
  const [modalError, setModalError] = useState("");

  const load = () => {
    enquiriesAPI
      .detail(id)
      .then((res) => {
        setEnquiry(res.data);
        setError("");
      })
      .catch((err) => setError(getApiErrorMessage(err)));
  };

  useEffect(() => {
    load();
    if (!isReadOnly) {
      coursesAPI.list().then((res) => setCourses(res.data)).catch(() => {});
    }
    if (canAssign) {
      usersAPI.counsellors().then((res) => setCounsellors(res.data)).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, canAssign, isReadOnly]);

  if (error && !enquiry) {
    return (
      <div>
        <AlertBanner type="error" message={error} />
        <Link to="/enquiries" className="btn btn-secondary">
          ← Back to Enquiries
        </Link>
      </div>
    );
  }
  if (!enquiry) return <div className="empty-state">Loading enquiry details...</div>;

  const isConfirmed = enquiry.status === "ADMISSION_CONFIRMED";
  const isReopenable = ["NOT_INTERESTED", "LOST"].includes(enquiry.status);
  const allowedNext =
    isReopenable && !canAssign ? [] : TRANSITION_OPTIONS[enquiry.status] || [];

  const openEditModal = () => {
    setEditForm({
      student_name: enquiry.student_name || "",
      parent_name: enquiry.parent_name || "",
      phone: enquiry.phone || "",
      email: enquiry.email || "",
      course: enquiry.course || "",
      source: enquiry.source || "WALK_IN",
      remarks: enquiry.remarks || "",
    });
    setModalError("");
    setEditModal(true);
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setModalError("");
    setBusy(true);
    try {
      const payload = {
        student_name: editForm.student_name,
        parent_name: editForm.parent_name,
        phone: editForm.phone,
        email: editForm.email,
        source: editForm.source,
        remarks: editForm.remarks,
      };
      if (!isConfirmed) payload.course = Number(editForm.course);
      const res = await enquiriesAPI.update(enquiry.id, payload);
      setEnquiry(res.data);
      setEditModal(false);
      setNotice("Enquiry details updated.");
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setModalError("");
    setBusy(true);
    try {
      const res = await enquiriesAPI.update(enquiry.id, { status: newStatus });
      setEnquiry(res.data);
      setStatusModal(false);
      setNotice("Enquiry status updated.");
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setModalError("");
    setBusy(true);
    try {
      const res = await enquiriesAPI.assign(enquiry.id, {
        counsellor_id: Number(assignCounsellorId),
        reason: assignReason,
      });
      setEnquiry(res.data);
      setAssignModal(false);
      setNotice("Enquiry reassigned successfully.");
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddInteraction = async (e) => {
    e.preventDefault();
    setModalError("");
    setBusy(true);
    try {
      const payload = {
        channel: intForm.channel,
        notes: intForm.notes,
        customer_feedback: intForm.customer_feedback,
      };
      if (intForm.new_status) payload.new_status = intForm.new_status;
      if (intForm.next_follow_up_at) {
        payload.next_follow_up_at = new Date(intForm.next_follow_up_at).toISOString();
        payload.next_follow_up_mode = intForm.next_follow_up_mode;
        payload.next_follow_up_purpose = intForm.next_follow_up_purpose;
      }
      const res = await enquiriesAPI.addInteraction(enquiry.id, payload);
      setEnquiry(res.data.enquiry);
      setInteractionModal(false);
      setIntForm({
        channel: "CALL",
        notes: "",
        customer_feedback: "",
        new_status: "",
        next_follow_up_at: "",
        next_follow_up_mode: "CALL",
        next_follow_up_purpose: "",
      });
      setNotice("Interaction recorded.");
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleFollowUp = async (e) => {
    e.preventDefault();
    setModalError("");
    setBusy(true);
    try {
      await enquiriesAPI.addFollowUp(enquiry.id, {
        scheduled_for: new Date(fuForm.scheduled_for).toISOString(),
        mode: fuForm.mode,
        purpose: fuForm.purpose,
      });
      setFuModal(false);
      setFuForm({ scheduled_for: "", mode: "CALL", purpose: "" });
      setNotice("Follow-up scheduled.");
      load();
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleFollowUpStatus = async (fuId, status) => {
    try {
      await followUpsAPI.update(fuId, { status });
      setNotice(`Follow-up marked ${status.toLowerCase()}.`);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    setModalError("");
    setBusy(true);
    try {
      const res = await enquiriesAPI.convert(enquiry.id, { notes: convertNotes });
      setEnquiry(res.data.enquiry);
      setConvertModal(false);
      setNotice(`Converted to admission ${res.data.admission.admission_ref}!`);
    } catch (err) {
      setModalError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Link to="/enquiries" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          ← Back to Enquiries
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="page-title">
              {enquiry.enquiry_code} — {enquiry.student_name}
            </h1>
            <StatusBadge value={enquiry.status} label={enquiry.status_display} />
            {enquiry.is_unattended && <span className="badge badge-danger">Unattended</span>}
          </div>
          <p className="page-subtitle">
            {enquiry.course_name} • {enquiry.source_display} • Registered {formatDate(enquiry.enquiry_date)}
          </p>
        </div>

        {!isReadOnly && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary" onClick={openEditModal}>
              Edit Details
            </button>
            {canAssign && !isConfirmed && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setAssignCounsellorId(enquiry.assigned_counsellor || "");
                  setAssignReason("");
                  setModalError("");
                  setAssignModal(true);
                }}
              >
                {enquiry.assigned_counsellor ? "Reassign" : "Assign Counsellor"}
              </button>
            )}
            {allowedNext.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setNewStatus(allowedNext[0]);
                  setModalError("");
                  setStatusModal(true);
                }}
              >
                Update Status
              </button>
            )}
            {!isConfirmed && (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setModalError("");
                    setFuModal(true);
                  }}
                >
                  + Follow-up
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setModalError("");
                    setInteractionModal(true);
                  }}
                >
                  + Log Interaction
                </button>
              </>
            )}
            {enquiry.status === "INTERESTED" && (
              <button
                type="button"
                className="btn btn-success"
                onClick={() => {
                  setConvertNotes("");
                  setModalError("");
                  setConvertModal(true);
                }}
              >
                Convert to Admission
              </button>
            )}
          </div>
        )}
      </div>

      {/* Visual Pipeline Stepper */}
      {(() => {
        const stages = [
          { key: "NEW", label: "New" },
          { key: "CONTACTED", label: "Contacted" },
          { key: "FOLLOW_UP_REQUIRED", label: "Follow-up Required" },
          { key: "INTERESTED", label: "Interested" },
          { key: "ADMISSION_CONFIRMED", label: "Admission Confirmed" },
        ];
        const currentIdx = stages.findIndex((s) => s.key === enquiry.status);
        const closedOut = ["NOT_INTERESTED", "LOST"].includes(enquiry.status);
        return (
          <div className="pipeline-stepper" aria-label="Enquiry pipeline stage">
            {stages.map((st, idx) => {
              const cls = closedOut
                ? ""
                : idx < currentIdx
                  ? "done"
                  : idx === currentIdx
                    ? "current"
                    : "";
              return (
                <span key={st.key} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span className={`pipeline-step ${cls}`}>{st.label}</span>
                  {idx < stages.length - 1 && <span className="pipeline-arrow">›</span>}
                </span>
              );
            })}
            {closedOut && (
              <span className="badge badge-danger" style={{ marginLeft: "auto" }}>
                Closed: {enquiry.status_display}
              </span>
            )}
          </div>
        );
      })()}

      <AlertBanner type="success" message={notice} onClose={() => setNotice("")} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      {enquiry.admission && (
        <div className="alert alert-success" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span>
            <strong>Confirmed Admission:</strong> {enquiry.admission.admission_ref} • Agreed Fee:{" "}
            <strong>{formatINR(enquiry.admission.agreed_fee)}</strong> • Date:{" "}
            {formatDate(enquiry.admission.admission_date)}
          </span>
          <Link to="/admissions" className="btn btn-secondary btn-sm">
            View in Admissions →
          </Link>
        </div>
      )}

      {/* Enquiry Overview Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h2 className="card-title">Enquiry Summary</h2>
        </div>
        <div className="card-body">
          <div className="info-grid">
            <div>
              <div className="info-item-label">Student</div>
              <div className="info-item-value">{enquiry.student_name}</div>
            </div>
            <div>
              <div className="info-item-label">Parent / Guardian</div>
              <div className="info-item-value">{enquiry.parent_name || "—"}</div>
            </div>
            <div>
              <div className="info-item-label">Phone</div>
              <div className="info-item-value tabular">{enquiry.phone}</div>
            </div>
            <div>
              <div className="info-item-label">Email</div>
              <div className="info-item-value">{enquiry.email || "—"}</div>
            </div>
            <div>
              <div className="info-item-label">Course &amp; Current Fee</div>
              <div className="info-item-value">
                {enquiry.course_name} ({formatINR(enquiry.course_fee)})
              </div>
            </div>
            <div>
              <div className="info-item-label">Assigned Counsellor</div>
              <div className="info-item-value">
                {enquiry.assigned_counsellor_name || (
                  <span className="badge badge-warning">Unassigned</span>
                )}
              </div>
            </div>
            <div>
              <div className="info-item-label">Created By</div>
              <div className="info-item-value">{enquiry.created_by_name}</div>
            </div>
            <div>
              <div className="info-item-label">Remarks</div>
              <div className="info-item-value">{enquiry.remarks || "—"}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Interactions & Feedback */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Interactions &amp; Feedback ({enquiry.interactions.length})</h2>
          </div>
          <div className="card-body">
            {enquiry.interactions.length === 0 ? (
              <div className="empty-state">No interactions recorded yet.</div>
            ) : (
              <div className="timeline">
                {enquiry.interactions.map((item) => (
                  <div className="timeline-item" key={item.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                      <strong>{item.channel_display}</strong>
                      <span style={{ color: "var(--text-muted)" }}>
                        {formatDateTime(item.interacted_at)}
                      </span>
                    </div>
                    <div style={{ marginTop: 6 }}>{item.notes}</div>
                    {item.customer_feedback && (
                      <div style={{ marginTop: 6, fontSize: 12.5, color: "var(--text-secondary)" }}>
                        <strong>Feedback:</strong> {item.customer_feedback}
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 6 }}>
                      Logged by {item.recorded_by_name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Follow-ups */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Follow-ups ({enquiry.follow_ups.length})</h2>
          </div>
          <div className="card-body">
            {enquiry.follow_ups.length === 0 ? (
              <div className="empty-state">No follow-ups scheduled yet.</div>
            ) : (
              <div className="timeline">
                {enquiry.follow_ups.map((fu) => (
                  <div className={`timeline-item ${fu.is_overdue ? "overdue" : ""}`} key={fu.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong>{formatDateTime(fu.scheduled_for)}</strong>
                      <StatusBadge
                        value={fu.is_overdue ? "OVERDUE" : fu.status}
                        label={fu.is_overdue ? "Overdue" : fu.status_display}
                      />
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                      {fu.mode_display} • Assigned to {fu.assigned_to_name}
                    </div>
                    {fu.purpose && <div style={{ marginTop: 4 }}>{fu.purpose}</div>}
                    {fu.outcome_notes && (
                      <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--text-secondary)" }}>
                        <strong>Outcome:</strong> {fu.outcome_notes}
                      </div>
                    )}
                    {!isReadOnly && fu.status === "PENDING" && (
                      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => handleFollowUpStatus(fu.id, "COMPLETED")}
                        >
                          Mark Completed
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleFollowUpStatus(fu.id, "MISSED")}
                        >
                          Mark Missed
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assignment History */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Assignment History ({enquiry.assignments.length})</h2>
        </div>
        <div className="table-wrap">
          {enquiry.assignments.length === 0 ? (
            <div className="empty-state">Not yet assigned to any counsellor.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Action By</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {enquiry.assignments.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDateTime(a.assigned_at)}</td>
                    <td>{a.previous_counsellor_name}</td>
                    <td>
                      <strong>{a.new_counsellor_name}</strong>
                    </td>
                    <td>{a.assigned_by_name}</td>
                    <td>{a.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Edit Enquiry Modal */}
      <Modal
        open={editModal}
        title={`Edit ${enquiry.enquiry_code}`}
        onClose={() => setEditModal(false)}
      >
        <form onSubmit={handleEditSave}>
          <AlertBanner type="error" message={modalError} />
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Student Name *</label>
              <input
                className="input"
                value={editForm.student_name}
                onChange={(e) => setEditForm({ ...editForm, student_name: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Parent / Guardian Name</label>
              <input
                className="input"
                value={editForm.parent_name}
                onChange={(e) => setEditForm({ ...editForm, parent_name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Phone Number *</label>
              <input
                className="input"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Email</label>
              <input
                className="input"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Course</label>
              <select
                className="select"
                value={editForm.course}
                disabled={isConfirmed}
                onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {isConfirmed && (
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                  Locked after admission confirmation.
                </div>
              )}
            </div>
            <div className="form-field">
              <label className="form-label">Source</label>
              <select
                className="select"
                value={editForm.source}
                onChange={(e) => setEditForm({ ...editForm, source: e.target.value })}
              >
                {ENQUIRY_SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field full">
              <label className="form-label">Remarks</label>
              <textarea
                className="textarea"
                value={editForm.remarks}
                onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
              />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status Modal */}
      <Modal
        open={statusModal}
        title="Update Enquiry Status"
        onClose={() => setStatusModal(false)}
        maxWidth={440}
      >
        <form onSubmit={handleStatusUpdate}>
          <AlertBanner type="error" message={modalError} />
          <div className="form-field" style={{ marginBottom: 14 }}>
            <label className="form-label">New Status</label>
            <select
              className="select"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              {allowedNext.map((s) => {
                const opt = ENQUIRY_STATUSES.find((o) => o.value === s);
                return (
                  <option key={s} value={s}>
                    {opt?.label || s}
                  </option>
                );
              })}
            </select>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 16 }}>
            Note: <em>Interested</em> and <em>Admission Confirmed</em> are separate stages. Use{" "}
            <strong>Convert to Admission</strong> to confirm joining.
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStatusModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Save Status
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Modal */}
      <Modal
        open={assignModal}
        title={enquiry.assigned_counsellor ? "Reassign Enquiry" : "Assign Counsellor"}
        onClose={() => setAssignModal(false)}
        maxWidth={460}
      >
        <form onSubmit={handleAssign}>
          <AlertBanner type="error" message={modalError} />
          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label">Active Counsellor *</label>
            <select
              className="select"
              value={assignCounsellorId}
              onChange={(e) => setAssignCounsellorId(e.target.value)}
              required
            >
              <option value="">Choose counsellor...</option>
              {counsellors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.open_enquiries} open)
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Reason</label>
            <input
              className="input"
              value={assignReason}
              onChange={(e) => setAssignReason(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setAssignModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Save Assignment
            </button>
          </div>
        </form>
      </Modal>

      {/* Interaction Modal */}
      <Modal
        open={interactionModal}
        title="Log Parent / Student Interaction"
        onClose={() => setInteractionModal(false)}
      >
        <form onSubmit={handleAddInteraction}>
          <AlertBanner type="error" message={modalError} />
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Channel *</label>
              <select
                className="select"
                value={intForm.channel}
                onChange={(e) => setIntForm({ ...intForm, channel: e.target.value })}
              >
                {INTERACTION_CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Update Status (optional)</label>
              <select
                className="select"
                value={intForm.new_status}
                onChange={(e) => setIntForm({ ...intForm, new_status: e.target.value })}
              >
                <option value="">Keep current ({enquiry.status_display})</option>
                {allowedNext.map((s) => (
                  <option key={s} value={s}>
                    {ENQUIRY_STATUSES.find((o) => o.value === s)?.label || s}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field full">
              <label className="form-label">Conversation Notes *</label>
              <textarea
                className="textarea"
                value={intForm.notes}
                onChange={(e) => setIntForm({ ...intForm, notes: e.target.value })}
                required
              />
            </div>
            <div className="form-field full">
              <label className="form-label">Customer / Parent Feedback</label>
              <input
                className="input"
                value={intForm.customer_feedback}
                onChange={(e) => setIntForm({ ...intForm, customer_feedback: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Schedule Next Follow-up (optional)</label>
              <input
                className="input"
                type="datetime-local"
                value={intForm.next_follow_up_at}
                onChange={(e) => setIntForm({ ...intForm, next_follow_up_at: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Follow-up Purpose</label>
              <input
                className="input"
                value={intForm.next_follow_up_purpose}
                onChange={(e) =>
                  setIntForm({ ...intForm, next_follow_up_purpose: e.target.value })
                }
                placeholder="e.g. Confirm demo class slot"
              />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setInteractionModal(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Save Interaction
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule Follow-up Modal */}
      <Modal
        open={fuModal}
        title="Schedule Follow-up"
        onClose={() => setFuModal(false)}
        maxWidth={460}
      >
        <form onSubmit={handleScheduleFollowUp}>
          <AlertBanner type="error" message={modalError} />
          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label">Date &amp; Time *</label>
            <input
              className="input"
              type="datetime-local"
              value={fuForm.scheduled_for}
              onChange={(e) => setFuForm({ ...fuForm, scheduled_for: e.target.value })}
              required
            />
          </div>
          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label">Mode</label>
            <select
              className="select"
              value={fuForm.mode}
              onChange={(e) => setFuForm({ ...fuForm, mode: e.target.value })}
            >
              {FOLLOW_UP_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Purpose</label>
            <input
              className="input"
              value={fuForm.purpose}
              onChange={(e) => setFuForm({ ...fuForm, purpose: e.target.value })}
              placeholder="e.g. Share fee schedule"
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setFuModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Convert to Admission Modal */}
      <Modal
        open={convertModal}
        title="Confirm Admission Conversion"
        onClose={() => setConvertModal(false)}
        maxWidth={480}
      >
        <form onSubmit={handleConvert}>
          <AlertBanner type="error" message={modalError} />
          <div className="alert alert-info">
            Converting <strong>{enquiry.student_name}</strong> for{" "}
            <strong>{enquiry.course_name}</strong> will lock the agreed course fee at{" "}
            <strong>{formatINR(enquiry.course_fee)}</strong> and create an Admission record for
            Accounts Staff. Pending follow-ups will be auto-cancelled.
          </div>
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Admission Notes (optional)</label>
            <textarea
              className="textarea"
              value={convertNotes}
              onChange={(e) => setConvertNotes(e.target.value)}
              placeholder="e.g. Documents verified, parent requested installment option"
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setConvertModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={busy}>
              {busy ? "Converting..." : "Confirm Admission"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
