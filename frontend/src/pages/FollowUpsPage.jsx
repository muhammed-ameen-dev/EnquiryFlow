import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { followUpsAPI } from "../services/endpoints";
import { formatDateTime, getApiErrorMessage } from "../utils/formatters";

const BUCKETS = [
  { key: "overdue", label: "Overdue" },
  { key: "upcoming", label: "Upcoming" },
  { key: "today", label: "Today" },
  { key: "completed", label: "Completed" },
];

export default function FollowUpsPage() {
  const { user } = useAuth();
  const isReadOnly = user.role === "DIRECTOR";
  const [searchParams, setSearchParams] = useSearchParams();
  const [bucket, setBucket] = useState(searchParams.get("bucket") || "overdue");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [actionTarget, setActionTarget] = useState(null);
  const [outcomeNotes, setOutcomeNotes] = useState("");
  const [actionStatus, setActionStatus] = useState("COMPLETED");
  const [rescheduleAt, setRescheduleAt] = useState("");

  const load = (selectedBucket) => {
    setLoading(true);
    followUpsAPI
      .list({ bucket: selectedBucket })
      .then((res) => {
        setItems(res.data);
        setError("");
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(bucket);
  }, [bucket]);

  const switchBucket = (key) => {
    setBucket(key);
    setSearchParams({ bucket: key });
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        status: actionStatus,
        outcome_notes: outcomeNotes,
      };
      if (actionStatus === "PENDING" && rescheduleAt) {
        payload.scheduled_for = new Date(rescheduleAt).toISOString();
      }
      await followUpsAPI.update(actionTarget.id, payload);
      setActionTarget(null);
      setNotice("Follow-up updated.");
      load(bucket);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Follow-ups</h1>
          <p className="page-subtitle">
            {user.role === "COUNSELLOR"
              ? "Your scheduled and overdue parent/student callbacks."
              : "Team-wide follow-up monitoring to prevent missed enquiries."}
          </p>
        </div>
      </div>

      <AlertBanner type="success" message={notice} onClose={() => setNotice("")} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      <div className="card">
        <div className="tabs">
          {BUCKETS.map((b) => (
            <button
              key={b.key}
              type="button"
              className={`tab-btn ${bucket === b.key ? "active" : ""}`}
              onClick={() => switchBucket(b.key)}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading follow-ups...</div>
          ) : items.length === 0 ? (
            <div className="empty-state">No {bucket} follow-ups found.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Scheduled For</th>
                  <th>Enquiry &amp; Student</th>
                  <th>Course</th>
                  <th>Mode</th>
                  <th>Assigned Counsellor</th>
                  <th>Purpose / Outcome</th>
                  <th>Status</th>
                  {!isReadOnly && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((fu) => (
                  <tr key={fu.id}>
                    <td>
                      <strong>{formatDateTime(fu.scheduled_for)}</strong>
                    </td>
                    <td>
                      <Link to={`/enquiries/${fu.enquiry}`}>
                        <strong>
                          {fu.enquiry_code} — {fu.student_name}
                        </strong>
                      </Link>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{fu.phone}</div>
                    </td>
                    <td>{fu.course_name}</td>
                    <td>{fu.mode_display}</td>
                    <td>{fu.assigned_to_name}</td>
                    <td style={{ maxWidth: 260 }}>
                      <div>{fu.purpose || "—"}</div>
                      {fu.outcome_notes && (
                        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                          Outcome: {fu.outcome_notes}
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusBadge
                        value={fu.is_overdue ? "OVERDUE" : fu.status}
                        label={fu.is_overdue ? "Overdue" : fu.status_display}
                      />
                    </td>
                    {!isReadOnly && (
                      <td>
                        {fu.status === "PENDING" ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setActionTarget(fu);
                              setActionStatus("COMPLETED");
                              setOutcomeNotes("");
                              setRescheduleAt("");
                            }}
                          >
                            Update
                          </button>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: 12 }}>Done</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(actionTarget)}
        title={actionTarget ? `Update Follow-up — ${actionTarget.student_name}` : "Update Follow-up"}
        onClose={() => setActionTarget(null)}
        maxWidth={460}
      >
        <form onSubmit={handleComplete}>
          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label">Status</label>
            <select
              className="select"
              value={actionStatus}
              onChange={(e) => setActionStatus(e.target.value)}
            >
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Reschedule (Keep Pending)</option>
              <option value="MISSED">Missed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          {actionStatus === "PENDING" && (
            <div className="form-field" style={{ marginBottom: 12 }}>
              <label className="form-label">New Date &amp; Time *</label>
              <input
                className="input"
                type="datetime-local"
                value={rescheduleAt}
                onChange={(e) => setRescheduleAt(e.target.value)}
                required
              />
            </div>
          )}
          <div className="form-field" style={{ marginBottom: 16 }}>
            <label className="form-label">Outcome Notes</label>
            <textarea
              className="textarea"
              value={outcomeNotes}
              onChange={(e) => setOutcomeNotes(e.target.value)}
              placeholder="Summary of the call or outcome..."
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setActionTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
