import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import BrandLogo from "../components/BrandLogo";
import InstituteBuildingIllustration from "../components/InstituteBuildingIllustration";
import { useAuth } from "../context/AuthContext";
import { ROLE_HOME, getApiErrorMessage } from "../utils/formatters";

const DEMO_ACCOUNTS = [
  { username: "director", role: "Director", name: "Ramesh Menon" },
  { username: "admin", role: "Admin", name: "Priya Nair" },
  { username: "manager", role: "Admission Manager", name: "Muhammad Ameen" },
  { username: "counsellor1", role: "Counsellor 1", name: "Anjali Thomas" },
  { username: "counsellor2", role: "Counsellor 2", name: "Karthik Raj" },
  { username: "counsellor3", role: "Counsellor 3", name: "Sneha Verma" },
  { username: "counsellor4", role: "Counsellor 4", name: "Fahad Ali" },
  { username: "accounts", role: "Accounts Staff", name: "Meera Pillai" },
];

const EyeIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <line x1="1" y1="1" x2="23" y2="23" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
  </svg>
);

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
      setError("Please enter both your username and password.");
      return;
    }
    setSubmitting(true);
    try {
      const loggedInUser = await login(username.trim(), password);
      navigate(ROLE_HOME[loggedInUser.role] || "/", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Sign in failed. Please check your credentials."));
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
      {/* Subtle soft white cloud atmosphere */}
      <div className="login-cloud login-cloud--tr" aria-hidden="true" />
      <div className="login-cloud login-cloud--bl" aria-hidden="true" />
      <div className="login-cloud login-cloud--br" aria-hidden="true" />
      <div className="login-cloud-bank" aria-hidden="true" />

      <div className="login-shell">
        {/* Left column (~58%) — EnquiryFlow wordmark, description & building */}
        <section className="login-brand-panel" aria-label="EnquiryFlow">
          <div className="login-hero-header">
            <div className="login-brand-lockup">
              <BrandLogo variant="hero" size={48} />
              <span className="login-brand-sep" aria-hidden="true" />
              <h1 className="login-brand-wordmark">
                <span className="word-enquiry">Enquiry</span>
                <span className="word-flow">Flow</span>
              </h1>
            </div>
            <p className="login-hero-desc">
              A complete CRM to manage enquiries, follow-ups, admissions and fee
              collections — all in one place.
            </p>
          </div>

          <div className="login-building-wrap">
            <InstituteBuildingIllustration />
          </div>
        </section>

        {/* Right column (~42%) — Refined white login card */}
        <section className="login-form-panel">
          <div className="login-card">
            <div className="login-form-box">
              <h2 className="login-title">Welcome Back</h2>
              <p className="login-subtitle">
                Sign in to access your EnquiryFlow workspace
              </p>

              <AlertBanner type="error" message={error} onClose={() => setError("")} />

              <form onSubmit={handleSubmit} className="login-form" noValidate>
                <div className="form-field">
                  <label className="form-label" htmlFor="username">
                    Username
                  </label>
                  <div className="input-with-icon">
                    <span className="input-lead-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <input
                      id="username"
                      className="input login-input"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="password">
                    Password
                  </label>
                  <div className="input-with-icon password-wrap">
                    <span className="input-lead-icon" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </span>
                    <input
                      id="password"
                      className="input login-input"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle icon-only"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary login-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="btn-spinner" aria-hidden="true" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <span>Sign In →</span>
                  )}
                </button>
              </form>
            </div>

            <div className="demo-drawer">
              <button
                type="button"
                className="demo-drawer-toggle"
                onClick={() => setDemoOpen((o) => !o)}
                aria-expanded={demoOpen}
              >
                <span>Local Demo Accounts</span>
                <span className="demo-drawer-hint">
                  {demoOpen ? "Hide ▲" : "8 roles • Show ▼"}
                </span>
              </button>

              {demoOpen && (
                <div className="demo-drawer-body">
                  <div className="demo-password-note">
                    Local demonstration password: <code>Demo@123</code>
                  </div>
                  <table className="demo-table">
                    <thead>
                      <tr>
                        <th>Username</th>
                        <th>Role</th>
                        <th>Name</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {DEMO_ACCOUNTS.map((acc) => (
                        <tr key={acc.username}>
                          <td><code>{acc.username}</code></td>
                          <td style={{ fontWeight: 500, color: "#172033" }}>{acc.role}</td>
                          <td style={{ color: "#64748b" }}>{acc.name}</td>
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
    </div>
  );
}
