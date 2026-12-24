import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { ROLE_HOME } from "../utils/formatters";

const ICONS = {
  dashboard: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  enquiries: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  ),
  followups: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 15" />
    </svg>
  ),
  admissions: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  payments: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  ),
  courses: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  ),
  users: (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  menu: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
  collapse: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  ),
  logout: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
  chevron: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
};

function getInitials(name) {
  if (!name) return "EF";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function getPageLabel(pathname, role) {
  if (pathname.startsWith("/dashboard/director")) return { group: "Overview", label: "Director Dashboard" };
  if (pathname.startsWith("/dashboard/admin")) return { group: "Overview", label: "Admin Console" };
  if (pathname.startsWith("/dashboard/manager")) return { group: "Overview", label: "Team Performance" };
  if (pathname.startsWith("/dashboard/counsellor")) return { group: "Overview", label: "Counsellor Workspace" };
  if (pathname.startsWith("/dashboard/accounts")) return { group: "Overview", label: "Accounts & Fees" };
  if (pathname.startsWith("/enquiries/")) return { group: "CRM Pipeline", label: "Enquiry Details" };
  if (pathname === "/enquiries") return { group: "CRM Pipeline", label: role === "COUNSELLOR" ? "My Enquiries" : "Enquiries" };
  if (pathname === "/follow-ups") return { group: "CRM Pipeline", label: "Follow-ups" };
  if (pathname === "/admissions") return { group: "Admissions & Finance", label: "Admissions" };
  if (pathname === "/payments") return { group: "Admissions & Finance", label: "Payments" };
  if (pathname === "/courses") return { group: "Configuration", label: "Courses" };
  if (pathname === "/users") return { group: "Configuration", label: "Staff" };
  return { group: "EnquiryFlow", label: "Workspace" };
}

function buildNavItems(role) {
  const dashboardPath = ROLE_HOME[role] || "/";
  const items = [
    { section: "Overview" },
    { to: dashboardPath, label: "Dashboard", icon: "dashboard" },
  ];

  if (["DIRECTOR", "ADMIN", "ADMISSION_MANAGER", "COUNSELLOR"].includes(role)) {
    items.push({ section: "CRM Pipeline" });
    items.push({
      to: "/enquiries",
      label: role === "COUNSELLOR" ? "My Enquiries" : "Enquiries",
      icon: "enquiries",
    });
    items.push({
      to: "/follow-ups",
      label: "Follow-ups",
      icon: "followups",
    });
  }

  items.push({ section: "Admissions & Finance" });
  items.push({ to: "/admissions", label: "Admissions", icon: "admissions" });
  if (["ACCOUNTS", "DIRECTOR"].includes(role)) {
    items.push({ to: "/payments", label: "Payments", icon: "payments" });
  }

  items.push({ section: "Configuration" });
  items.push({ to: "/courses", label: "Courses", icon: "courses" });
  if (role === "ADMIN") {
    items.push({ to: "/users", label: "Staff", icon: "users" });
  }

  return items;
}

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const navItems = buildNavItems(user?.role);
  const crumb = getPageLabel(pathname, user?.role);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <div
        className={`sidebar-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <BrandLogo variant="hero" size={30} className="sidebar-cap-icon" />
          <span className="sidebar-brand-sep" aria-hidden="true" />
          <div className="brand-text">
            <div className="brand-title">
              <span className="sidebar-word-enquiry">Enquiry</span>
              <span className="sidebar-word-flow">Flow</span>
            </div>
            <div className="brand-subtitle">Institute CRM</div>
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
                title={collapsed ? item.label : undefined}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="nav-icon" aria-hidden="true">{ICONS[item.icon]}</span>
                <span className="nav-label-text">{item.label}</span>
              </NavLink>
            )
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar-chip">{getInitials(user?.full_name)}</div>
          <div className="sidebar-user-meta" style={{ minWidth: 0 }}>
            <div className="sidebar-user-name">{user?.full_name}</div>
            <div className="sidebar-user-role">{user?.role_display}</div>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Open navigation menu"
            >
              {ICONS.menu}
            </button>
            <button
              type="button"
              className="collapse-btn"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {ICONS.collapse}
            </button>
            <div>
              <div className="topbar-crumb">{crumb.group}</div>
              <div className="topbar-page-title">{crumb.label}</div>
            </div>
          </div>

          <div className="topbar-right">
            <span className="topbar-date">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <div className="profile-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="topbar-user-pill"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
              >
                <span className="topbar-user-dot" aria-hidden="true">
                  {getInitials(user?.full_name)}
                </span>
                <span className="topbar-user-meta">
                  <span className="topbar-user-name">{user?.full_name}</span>
                  <span className="topbar-user-role">{user?.role_display}</span>
                </span>
                <span className={`topbar-chevron ${menuOpen ? "open" : ""}`} aria-hidden="true">
                  {ICONS.chevron}
                </span>
              </button>

              {menuOpen && (
                <div className="profile-dropdown" role="menu">
                  <div className="profile-dropdown-meta">
                    <div style={{ fontWeight: 600, color: "var(--text-heading)", fontSize: 13 }}>
                      {user?.full_name}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                      {user?.role_display} • <code>{user?.username}</code>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    role="menuitem"
                    onClick={handleLogout}
                  >
                    {ICONS.logout}
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
