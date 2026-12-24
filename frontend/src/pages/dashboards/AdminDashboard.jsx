import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import { dashboardAPI } from "../../services/endpoints";
import { getApiErrorMessage } from "../../utils/formatters";

const I = {
  users: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  book: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>,
  inbox: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>,
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardAPI
      .admin()
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state">Loading admin console...</div>;

  const counsellorRole = data.role_counts.find((r) => r.role === "COUNSELLOR")?.count ?? 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Console</h1>
          <p className="page-subtitle">
            Manage internal staff accounts, courses, enquiries, and lead assignments across the institute.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/users" className="btn btn-secondary">
            Manage Users
          </Link>
          <Link to="/courses" className="btn btn-secondary">
            Manage Courses
          </Link>
          <Link to="/enquiries" className="btn btn-primary">
            View Enquiries
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Staff Accounts"
          value={data.total_users}
          hint={`${data.active_users} active • ${counsellorRole} counsellors`}
          icon={I.users}
        />
        <StatCard
          label="Courses"
          value={data.total_courses}
          hint={`${data.active_courses} active in enquiry forms`}
          accent="purple"
          icon={I.book}
        />
        <StatCard
          label="Total Enquiries"
          value={data.total_enquiries}
          hint={`${data.confirmed_admissions} confirmed admissions`}
          accent="success"
          icon={I.check}
        />
        <StatCard
          label="Unassigned Enquiries"
          value={data.unassigned_enquiries}
          hint={`${data.unattended_enquiries} unattended leads`}
          accent={data.unassigned_enquiries > 0 ? "warning" : "neutral"}
          icon={I.inbox}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Staff by Role</h2>
              <div className="card-caption">Distribution across the five CRM roles</div>
            </div>
          </div>
          <div className="card-body">
            <ProgressBar items={data.role_counts} color="var(--grad-purple)" />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Administrative Actions</h2>
              <div className="card-caption">Direct shortcuts to live management screens</div>
            </div>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Link to="/users" className="quick-action-row">
              <span>Create or manage staff &amp; counsellor accounts</span>
              <span style={{ color: "var(--blue-light)" }}>→</span>
            </Link>
            <Link to="/courses" className="quick-action-row">
              <span>Add or edit courses, fees, duration &amp; status</span>
              <span style={{ color: "var(--blue-light)" }}>→</span>
            </Link>
            <Link to="/enquiries?unassigned=true" className="quick-action-row">
              <span>Assign unassigned enquiries</span>
              <span className="badge badge-warning">{data.unassigned_enquiries}</span>
            </Link>
            <Link to="/enquiries?unattended=true" className="quick-action-row">
              <span>Inspect unattended enquiries</span>
              <span className="badge badge-danger">{data.unattended_enquiries}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
