import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import { useAuth } from "../context/AuthContext";
import { ROLE_HOME, getApiErrorMessage } from "../utils/formatters";

const DEMO_ACCOUNTS = [
  { username: "director", role: "Director", scope: "Executive overview (RO)" },
  { username: "admin", role: "Admin", scope: "Users, courses & CRM" },
  { username: "manager", role: "Admission Manager", scope: "Team & follow-ups" },
  { username: "counsellor1", role: "Counsellor 1", scope: "Anjali Thomas" },
  { username: "counsellor2", role: "Counsellor 2", scope: "Karthik Raj" },
  { username: "counsellor3", role: "Counsellor 3", scope: "Sneha Verma" },
  { username: "counsellor4", role: "Counsellor 4", scope: "Fahad Ali" },
  { username: "accounts", role: "Accounts Staff", scope: "Fees & receipts" },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={ROLE_HOME[user.role] || "/"} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter both your staff username and password.");
      return;
    }
    setSubmitting(true);
    try {
      const loggedInUser = await login(username.trim(), password);
      navigate(ROLE_HOME[loggedInUser.role] || "/", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Login failed. Check your staff credentials."));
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
      {/* Editorial Forest Brand Panel */}
      <section className="login-brand-panel" aria-label="EnquiryFlow overview">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="brand-mark" style={{ width: 42, height: 42, fontSize: 15 }}>
            EF
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#f7f8f5", letterSpacing: "-0.01em" }}>
              EnquiryFlow
            </div>
            <div style={{ fontSize: 12, color: "#9eb0a2" }}>
              Coaching Institute Enquiry &amp; Admission CRM
            </div>
          </div>
        </div>

        <div style={{ margin: "40px 0" }}>
          <h1 className="login-brand-headline">
            Every enquiry tracked. Every follow-up kept.
          </h1>
          <p className="login-brand-copy">
            One calm, centralised workspace helping your admissions team turn walk-in and phone
            enquiries into confirmed admissions—with live fee and conversion visibility.
          </p>

          <div className="login-pillars">
            <div className="login-pillar">
              <span className="login-pillar-accent" aria-hidden="true" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#f7f8f5" }}>
                  Centralised Pipeline
                </div>
                <div style={{ fontSize: 12.5, color: "#a8b9a7" }}>
                  Replace paper notes with structured ownership across all four counsellors.
                </div>
              </div>
            </div>
            <div className="login-pillar">
              <span className="login-pillar-accent" aria-hidden="true" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#f7f8f5" }}>
                  Disciplined Follow-ups
                </div>
                <div style={{ fontSize: 12.5, color: "#a8b9a7" }}>
                  Track upcoming and overdue callbacks so interested parents never go cold.
                </div>
              </div>
            </div>
            <div className="login-pillar">
              <span className="login-pillar-accent" aria-hidden="true" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#f7f8f5" }}>
                  Clear Financial Oversight
                </div>
                <div style={{ fontSize: 12.5, color: "#a8b9a7" }}>
                  Keep Admission Value, Collected Payments, and Outstanding Fees distinct.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12, color: "#8ea093" }}>
          Internal Staff Portal • Role-Based Access Control
        </div>
      </section>

      {/* Clean Ivory Sign-in Panel */}
      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-form-box">
            <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Staff Sign In
            </h2>
            <p style={{ margin: "0 0 22px", fontSize: 13.5, color: "var(--text-muted)" }}>
              Sign in with your institute account to access your workspace.
            </p>

            <AlertBanner type="error" message={error} onClose={() => setError("")} />

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="form-field">
                <label className="form-label" htmlFor="username">
                  Username
                </label>
                <input
                  id="username"
                  className="input"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter staff username"
                  required
                  autoFocus
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="password">
                  Password
                </label>
                <div className="password-wrap">
                  <input
                    id="password"
                    className="input"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ marginTop: 4, padding: "11px 16px", fontSize: 14 }}
                disabled={submitting}
              >
                {submitting ? "Signing in..." : "Sign in to EnquiryFlow"}
              </button>
            </form>
          </div>

          {/* Discreet Demo Staff Access Panel (no public signup) */}
          <div className="demo-drawer">
            <button
              type="button"
              className="demo-drawer-toggle"
              onClick={() => setDemoOpen((o) => !o)}
              aria-expanded={demoOpen}
            >
              <span>Demo Staff Access (8 seeded accounts)</span>
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                {demoOpen ? "Hide ▲" : "Show ▼"}
              </span>
            </button>

            {demoOpen && (
              <div className="demo-drawer-body">
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 4 }}>
                  Local prototype password for all demo accounts:{" "}
                  <code style={{ color: "var(--forest)", fontWeight: 600 }}>Demo@123</code>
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
                          <code>{acc.username}</code>
                        </td>
                        <td style={{ fontWeight: 500 }}>{acc.role}</td>
                        <td style={{ color: "var(--text-muted)" }}>{acc.scope}</td>
                        <td style={{ textAlign: "right" }}>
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
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
