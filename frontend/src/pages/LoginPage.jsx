import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import { useAuth } from "../context/AuthContext";
import { ROLE_HOME, getApiErrorMessage } from "../utils/formatters";

const DEMO_ACCOUNTS = [
  { username: "director", role: "Director", access: "Read-only executive metrics" },
  { username: "admin", role: "Admin", access: "Users, courses, enquiries & assign" },
  { username: "manager", role: "Admission Manager", access: "Team supervision & reassign" },
  { username: "counsellor1", role: "Counsellor (1)", access: "Anjali Thomas (own leads)" },
  { username: "counsellor2", role: "Counsellor (2)", access: "Karthik Raj (own leads)" },
  { username: "counsellor3", role: "Counsellor (3)", access: "Sneha Verma (own leads)" },
  { username: "counsellor4", role: "Counsellor (4)", access: "Fahad Ali (own leads)" },
  { username: "accounts", role: "Accounts Staff", access: "Admissions & fee payments" },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={ROLE_HOME[user.role] || "/"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login(username.trim(), password);
      navigate(ROLE_HOME[loggedInUser.role] || "/", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Login failed. Check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  const prefill = (demoUsername) => {
    setUsername(demoUsername);
    setPassword("Demo@123");
    setError("");
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
            <div className="brand-mark" style={{ width: 42, height: 42, fontSize: 18 }}>
              EF
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#0f172a" }}>
                EnquiryFlow
              </h1>
              <div style={{ fontSize: 12.5, color: "#64748b" }}>
                Coaching Institute Enquiry &amp; Admission CRM
              </div>
            </div>
          </div>

          <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 600 }}>Sign in to your account</h2>
          <p style={{ margin: "0 0 18px", fontSize: 13, color: "#64748b" }}>
            Authenticated via Django backend with role-based permissions.
          </p>

          <AlertBanner type="error" message={error} />

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="username">
                Username
              </label>
              <input
                id="username"
                className="input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. director, manager, counsellor1"
                required
                autoFocus
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ marginTop: 6, padding: "10px 16px" }}
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <div className="demo-card">
          <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>
            Seeded Demo Accounts (Local Prototype)
          </div>
          <div style={{ fontSize: 12.5, color: "#cbd5e1", marginTop: 4 }}>
            Password for all demo accounts: <code style={{ color: "#93c5fd" }}>Demo@123</code>. Click Fill to populate the form — real backend login is still executed.
          </div>

          <table className="demo-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                <th>Scope</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {DEMO_ACCOUNTS.map((acc) => (
                <tr key={acc.username}>
                  <td>
                    <code style={{ color: "#fff" }}>{acc.username}</code>
                  </td>
                  <td>{acc.role}</td>
                  <td style={{ color: "#94a3b8", fontSize: 11.5 }}>{acc.access}</td>
                  <td>
                    <button
                      type="button"
                      className="demo-fill-btn"
                      onClick={() => prefill(acc.username)}
                    >
                      Fill
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
