import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import { dashboardAPI } from "../../services/endpoints";
import { getApiErrorMessage } from "../../utils/formatters";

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
  if (!data) return <div className="empty-state">Loading admin dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage users, courses, enquiries, and lead assignments across the institute.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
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
          label="Total Users"
          value={data.total_users}
          hint={`${data.active_users} active accounts`}
          accent="primary"
        />
        <StatCard
          label="Courses"
          value={data.total_courses}
          hint={`${data.active_courses} active in enquiry forms`}
          accent="purple"
        />
        <StatCard
          label="Total Enquiries"
          value={data.total_enquiries}
          hint={`${data.confirmed_admissions} confirmed admissions`}
          accent="success"
        />
        <StatCard
          label="Unassigned Enquiries"
          value={data.unassigned_enquiries}
          hint={`${data.unattended_enquiries} unattended leads`}
          accent={data.unassigned_enquiries > 0 ? "warning" : "neutral"}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Users by Role</h2>
          </div>
          <div className="card-body">
            <ProgressBar items={data.role_counts} color="var(--primary)" />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Quick Actions</h2>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Link to="/users" className="btn btn-secondary" style={{ justifyContent: "flex-start" }}>
              Create or manage staff &amp; counsellor accounts
            </Link>
            <Link to="/courses" className="btn btn-secondary" style={{ justifyContent: "flex-start" }}>
              Add or edit courses, fees, duration &amp; availability
            </Link>
            <Link to="/enquiries?unassigned=true" className="btn btn-secondary" style={{ justifyContent: "flex-start" }}>
              Review unassigned enquiries ({data.unassigned_enquiries})
            </Link>
            <Link to="/enquiries?unattended=true" className="btn btn-secondary" style={{ justifyContent: "flex-start" }}>
              Inspect unattended enquiries ({data.unattended_enquiries})
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
