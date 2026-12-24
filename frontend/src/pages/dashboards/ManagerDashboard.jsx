import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { dashboardAPI } from "../../services/endpoints";
import { getApiErrorMessage } from "../../utils/formatters";

const PIPELINE_ORDER = [
  { key: "NEW", label: "New", color: "var(--status-slate)" },
  { key: "CONTACTED", label: "Contacted", color: "var(--status-teal)" },
  { key: "FOLLOW_UP_REQUIRED", label: "Follow-up Req.", color: "var(--copper)" },
  { key: "INTERESTED", label: "Interested", color: "var(--status-green)" },
  { key: "ADMISSION_CONFIRMED", label: "Confirmed", color: "var(--forest)" },
];

const I = {
  team: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  inbox: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>,
  alert: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>,
  trend: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
};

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
  if (!data) return <div className="empty-state">Loading team performance...</div>;

  const statusMap = Object.fromEntries(data.status_breakdown.map((s) => [s.status, s.count]));
  const maxStage = Math.max(1, ...PIPELINE_ORDER.map((s) => statusMap[s.key] || 0));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Performance</h1>
          <p className="page-subtitle">
            Monitor your four counsellors, manage enquiries, and prevent missed follow-ups.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/enquiries?unassigned=true" className="btn btn-secondary">
            Unassigned ({data.unassigned_enquiries})
          </Link>
          <Link to="/follow-ups?bucket=overdue" className="btn btn-primary">
            Overdue Follow-ups ({data.overdue_follow_ups})
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Team Enquiries" value={data.team_enquiries} hint={`${data.confirmed_admissions} confirmed`} icon={I.team} />
        <StatCard
          label="Unassigned Enquiries"
          value={data.unassigned_enquiries}
          hint="Needs manual assignment"
          accent={data.unassigned_enquiries > 0 ? "warning" : "neutral"}
          icon={I.inbox}
        />
        <StatCard
          label="Overdue Follow-ups"
          value={data.overdue_follow_ups}
          hint={`${data.pending_follow_ups} total pending`}
          accent={data.overdue_follow_ups > 0 ? "danger" : "success"}
          icon={I.alert}
        />
        <StatCard
          label="Unattended Leads"
          value={data.unattended_enquiries}
          hint="Stale NEW (>24h) or overdue"
          accent={data.unattended_enquiries > 0 ? "danger" : "success"}
          icon={I.alert}
        />
        <StatCard
          label="Conversion Rate"
          value={`${data.conversion_rate}%`}
          hint="Confirmed ÷ Team Enquiries"
          accent="teal"
          icon={I.trend}
        />
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Enquiry Pipeline</h2>
            <div className="card-caption">Live team progress across core conversion stages</div>
          </div>
          <Link to="/enquiries" className="btn btn-secondary btn-sm">
            Open All Enquiries
          </Link>
        </div>
        <div className="card-body">
          <div className="funnel-grid">
            {PIPELINE_ORDER.map((stage) => {
              const count = statusMap[stage.key] || 0;
              return (
                <div className="funnel-stage" key={stage.key}>
                  <span className="funnel-stage-label">{stage.label}</span>
                  <span className="funnel-stage-value">{count}</span>
                  <div className="funnel-stage-bar">
                    <div
                      className="funnel-stage-fill"
                      style={{ width: `${Math.round((count / maxStage) * 100)}%`, background: stage.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Counsellor Workload</h2>
              <div className="card-caption">Click any counsellor name to view their enquiries</div>
            </div>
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
                    <td className="tabular" style={{ color: "var(--forest)", fontWeight: 700 }}>
                      {c.confirmed_admissions}
                    </td>
                    <td className="tabular">
                      {c.overdue_follow_ups > 0 ? (
                        <StatusBadge value="OVERDUE" label={`${c.overdue_follow_ups}`} />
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

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Priority Actions</h2>
              <div className="card-caption">Jump directly to queues needing attention</div>
            </div>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Link to="/enquiries?unassigned=true" className="quick-action-row">
              <span>Assign unassigned enquiries</span>
              <span className="badge badge-warning">{data.unassigned_enquiries}</span>
            </Link>
            <Link to="/follow-ups?bucket=overdue" className="quick-action-row">
              <span>Review overdue follow-ups</span>
              <span className="badge badge-danger">{data.overdue_follow_ups}</span>
            </Link>
            <Link to="/enquiries?unattended=true" className="quick-action-row">
              <span>Reassign unattended leads</span>
              <span className="badge badge-terracotta">{data.unattended_enquiries}</span>
            </Link>
            <Link to="/admissions" className="quick-action-row">
              <span>Inspect confirmed admissions</span>
              <span className="badge badge-success">{data.confirmed_admissions}</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
