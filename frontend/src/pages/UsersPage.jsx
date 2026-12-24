import { useEffect, useState } from "react";
import AlertBanner from "../components/AlertBanner";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import { usersAPI } from "../services/endpoints";
import { ROLE_OPTIONS, getApiErrorMessage } from "../utils/formatters";

const EMPTY_USER = {
  username: "",
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  role: "COUNSELLOR",
  password: "",
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const params = {};
    if (roleFilter) params.role = roleFilter;
    if (search.trim()) params.search = search.trim();
    usersAPI
      .list(params)
      .then((res) => {
        setUsers(res.data);
        setError("");
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_USER);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      username: u.username,
      email: u.email,
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      phone: u.phone || "",
      role: u.role,
      password: "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload = { ...form };
      if (editing && !payload.password) delete payload.password;
      if (editing) {
        await usersAPI.update(editing.id, payload);
        setNotice("User updated.");
      } else {
        await usersAPI.create(payload);
        setNotice("User account created.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    setWarning("");
    try {
      const res = await usersAPI.toggleActive(u.id);
      setNotice(
        `${u.full_name} is now ${res.data.user.is_active ? "active" : "deactivated"}.`
      );
      if (res.data.warning) setWarning(res.data.warning);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users &amp; Roles</h1>
          <p className="page-subtitle">
            Create staff and counsellor accounts, assign roles, and activate or deactivate login access.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          + Add User
        </button>
      </div>

      <AlertBanner type="success" message={notice} onClose={() => setNotice("")} />
      <AlertBanner type="warning" message={warning} onClose={() => setWarning("")} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      <div className="card">
        <div className="filter-bar">
          <input
            className="input"
            style={{ minWidth: 220, flex: 1 }}
            placeholder="Search name, username, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="empty-state">No users found.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.full_name}</strong>
                    </td>
                    <td>
                      <code>{u.username}</code>
                    </td>
                    <td>{u.email}</td>
                    <td className="tabular">{u.phone || "—"}</td>
                    <td>
                      <span className="badge badge-purple">{u.role_display}</span>
                    </td>
                    <td>
                      <StatusBadge value={u.is_active ? "ACTIVE" : "INACTIVE"} />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(u)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${u.is_active ? "btn-ghost" : "btn-success"}`}
                          style={u.is_active ? { color: "var(--danger)" } : {}}
                          onClick={() => handleToggleActive(u)}
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit User — ${editing.username}` : "Create User Account"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave}>
          <AlertBanner type="error" message={formError} />
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">First Name</label>
              <input
                className="input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Last Name</label>
              <input
                className="input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Username *</label>
              <input
                className="input"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Email *</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label className="form-label">Role *</label>
              <select
                className="select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field full">
              <label className="form-label">
                {editing ? "Reset Password (leave blank to keep current)" : "Password *"}
              </label>
              <input
                className="input"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!editing}
              />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Account"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
