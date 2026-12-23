import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import { dashboardAPI } from "../../services/endpoints";
import { getApiErrorMessage } from "../../utils/formatters";

export default function ManagerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardAPI
      .manager()
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state">Loading manager dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admission Manager Dashboard</h1>
          <p className="page-subtitle">
            Monitor team workload, distribute enquiries, catch overdue follow-ups, and reassign unattended leads.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link to="/enquiries?unassigned=true" className="btn btn-secondary">
            Unassigned ({data.unassigned_enquiries})
          </Link>
          <Link to="/follow-ups?bucket=overdue" className="btn btn-primary">
            Overdue Follow-ups ({data.overdue_follow_ups})
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Team Enquiries" value={data.team_enquiries} hint={`${data.conversion_rate}% conversion rate`} accent="primary" />
        <StatCard
          label="Unassigned"
          value={data.unassigned_enquiries}
          hint="Needs manual assignment"
          accent={data.unassigned_enquiries > 0 ? "warning" : "neutral"}
        />
        <StatCard
          label="Overdue Follow-ups"
          value={data.overdue_follow_ups}
          hint={`${data.pending_follow_ups} total pending`}
          accent={data.overdue_follow_ups > 0 ? "danger" : "success"}
        />
        <StatCard
          label="Unattended Leads"
          value={data.unattended_enquiries}
          hint="Stale NEW (>24h) or overdue"
          accent={data.unattended_enquiries > 0 ? "danger" : "success"}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Status Distribution</h2>
          </div>
          <div className="card-body">
            <ProgressBar items={data.status_breakdown} color="var(--primary)" />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Counsellor Workload Summary</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Counsellor</th>
                  <th>Assigned</th>
                  <th>Open</th>
                  <th>Confirmed</th>
                  <th>Overdue</th>
                  <th>Unattended</th>
                </tr>
              </thead>
              <tbody>
                {data.counsellor_workload.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/enquiries?assigned_counsellor=${c.id}`}>
                        <strong>{c.full_name}</strong>
                      </Link>
                    </td>
                    <td className="tabular">{c.total_enquiries}</td>
                    <td className="tabular">{c.open_enquiries}</td>
                    <td className="tabular" style={{ color: "var(--success)", fontWeight: 600 }}>
                      {c.confirmed_admissions}
                    </td>
                    <td className="tabular">
                      {c.overdue_follow_ups > 0 ? (
                        <span className="badge badge-danger">{c.overdue_follow_ups}</span>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="tabular">{c.unattended_enquiries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
