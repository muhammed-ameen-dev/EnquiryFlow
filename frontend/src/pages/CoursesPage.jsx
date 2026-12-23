import { useEffect, useState } from "react";
import AlertBanner from "../components/AlertBanner";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { coursesAPI } from "../services/endpoints";
import { formatINR, getApiErrorMessage } from "../utils/formatters";

const EMPTY_COURSE = {
  name: "",
  code: "",
  duration_months: 12,
  fee: "",
  description: "",
  is_active: true,
};

export default function CoursesPage() {
  const { user } = useAuth();
  const isAdmin = user.role === "ADMIN";

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    coursesAPI
      .list()
      .then((res) => {
        setCourses(res.data);
        setError("");
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_COURSE);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditing(course);
    setForm({
      name: course.name,
      code: course.code || "",
      duration_months: course.duration_months,
      fee: course.fee,
      description: course.description || "",
      is_active: course.is_active,
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        duration_months: Number(form.duration_months),
      };
      if (editing) {
        await coursesAPI.update(editing.id, payload);
        setNotice("Course updated.");
      } else {
        await coursesAPI.create(payload);
        setNotice("Course added.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (course) => {
    try {
      await coursesAPI.update(course.id, { is_active: !course.is_active });
      setNotice(`Course marked ${course.is_active ? "inactive" : "active"}.`);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete "${course.name}"?`)) return;
    try {
      await coursesAPI.remove(course.id);
      setNotice("Course deleted.");
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Courses</h1>
          <p className="page-subtitle">
            {isAdmin
              ? "Manage coaching courses, fees, duration, and active status. Historical admissions keep their fee snapshot."
              : "Active and past courses offered by the coaching institute."}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + Add Course
          </button>
        )}
      </div>

      <AlertBanner type="success" message={notice} onClose={() => setNotice("")} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading courses...</div>
          ) : courses.length === 0 ? (
            <div className="empty-state">No courses configured yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Code</th>
                  <th>Duration</th>
                  <th>Current Fee</th>
                  <th>Enquiries</th>
                  <th>Status</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      {c.description && (
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {c.description}
                        </div>
                      )}
                    </td>
                    <td>{c.code || "—"}</td>
                    <td>{c.duration_months} mo</td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {formatINR(c.fee)}
                    </td>
                    <td className="tabular">{c.enquiry_count}</td>
                    <td>
                      <StatusBadge value={c.is_active ? "ACTIVE" : "INACTIVE"} />
                    </td>
                    {isAdmin && (
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEdit(c)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleToggle(c)}
                          >
                            {c.is_active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: "var(--danger)" }}
                            onClick={() => handleDelete(c)}
                          >
                            Delete
                          </button>
                        </div>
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
        open={modalOpen}
        title={editing ? `Edit Course — ${editing.name}` : "Add New Course"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave}>
          <AlertBanner type="error" message={formError} />
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Course Name *</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Course Code</label>
              <input
                className="input"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. NEET-2Y"
              />
            </div>
            <div className="form-field">
              <label className="form-label">Duration (months) *</label>
              <input
                className="input tabular"
                type="number"
                min="1"
                value={form.duration_months}
                onChange={(e) => setForm({ ...form, duration_months: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Course Fee (INR) *</label>
              <input
                className="input tabular"
                type="number"
                step="0.01"
                min="1"
                value={form.fee}
                onChange={(e) => setForm({ ...form, fee: e.target.value })}
                required
              />
            </div>
            <div className="form-field full">
              <label className="form-label">Description</label>
              <textarea
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
                Active (available in new enquiry forms)
              </label>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Course"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
