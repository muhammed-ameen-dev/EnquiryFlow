import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLE_HOME } from "../utils/formatters";

function buildNavItems(role) {
  const dashboardPath = ROLE_HOME[role] || "/";
  const items = [
    { section: "Overview" },
    { to: dashboardPath, label: "Dashboard", icon: "▦" },
  ];

  if (["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR"].includes(role)) {
    items.push({ section: "CRM Pipeline" });
    items.push({
      to: "/enquiries",
      label: role === "COUNSELLOR" ? "My Enquiries" : "Enquiries",
      icon: "◎",
    });
    items.push({
      to: "/follow-ups",
      label: "Follow-ups",
      icon: "◷",
    });
  }

  items.push({ section: "Admissions & Finance" });
  items.push({ to: "/admissions", label: "Admissions", icon: "✓" });
  if (["ACCOUNTS", "DIRECTOR"].includes(role)) {
    items.push({ to: "/payments", label: "Payment History", icon: "₹" });
  }

  items.push({ section: "Configuration" });
  items.push({ to: "/courses", label: "Courses", icon: "▤" });
  if (role === "ADMIN") {
    items.push({ to: "/users", label: "Users & Roles", icon: "☻" });
  }

  return items;
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = buildNavItems(user?.role);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">EF</div>
          <div>
            <div className="brand-title">EnquiryFlow</div>
            <div className="brand-subtitle">Institute Admission CRM</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item, idx) =>
            item.section ? (
              <div className="nav-section-label" key={`sec-${idx}`}>
                {item.section}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            )
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-name">{user?.full_name}</div>
          <div className="sidebar-user-role">{user?.role_display}</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
            <span style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>
              Signed in as <strong style={{ color: "var(--text-primary)" }}>{user?.role_display}</strong>
            </span>
          </div>

          <div className="topbar-right">
            <span className="badge badge-info">{user?.username}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
