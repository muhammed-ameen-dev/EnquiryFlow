import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import PipelineBarChart from "../../components/PipelineBarChart";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { dashboardAPI, enquiriesAPI, followUpsAPI } from "../../services/endpoints";
import { formatDate, formatDateTime, getApiErrorMessage } from "../../utils/formatters";

const I = {
  team: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  inbox: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>,
  alert: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>,
  trend: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
};

function initialsOf(name) {
  return (name || "C")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function ManagerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [upcomingFollowUps, setUpcomingFollowUps] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      dashboardAPI.manager(),
      enquiriesAPI.list().catch(() => ({ data: [] })),
      followUpsAPI.list({ bucket: "upcoming" }).catch(() => ({ data: [] })),
    ])
      .then(([dashRes, enqRes, fuRes]) => {
        setData(dashRes.data);
        setRecentEnquiries((enqRes.data || []).slice(0, 5));
        setUpcomingFollowUps((fuRes.data || []).slice(0, 5));
      })
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state loading-state">Loading team performance...</div>;

  return (
    <div>
      <div className="dashboard-hero">
        <div className="dashboard-hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Team Supervision • 4 Counsellors
          </div>
          <h1 className="dashboard-hero-title">Team Performance</h1>
          <p className="dashboard-hero-subtitle">
            Welcome, {user?.full_name || user?.first_name}. Monitor counsellor workloads, distribute leads, and keep follow-ups on schedule.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <Link to="/enquiries?unassigned=true" className="btn hero-btn-ghost">
            Unassigned ({data.unassigned_enquiries})
          </Link>
          <Link to="/follow-ups?bucket=overdue" className="btn hero-btn-white">
            Overdue Follow-ups ({data.overdue_follow_ups}) →
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Team Enquiries"
          value={data.team_enquiries}
          hint={`${data.confirmed_admissions} confirmed admissions`}
          accent="primary"
          featured
          icon={I.team}
        />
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
          hint={`${data.pending_follow_ups} pending • ${data.unattended_enquiries} unattended`}
          accent={data.overdue_follow_ups > 0 ? "danger" : "success"}
          icon={I.alert}
        />
        <StatCard
          label="Conversion Rate"
          value={`${data.conversion_rate}%`}
          hint="Confirmed ÷ Team Enquiries"
          accent="indigo"
          icon={I.trend}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Enquiry Pipeline</h2>
              <div className="card-caption">Live team distribution across all enquiry statuses</div>
            </div>
            <Link to="/enquiries" className="btn btn-secondary btn-sm">
              All Enquiries
            </Link>
          </div>
          <div className="card-body">
            <PipelineBarChart items={data.status_breakdown} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Priority Actions</h2>
              <div className="card-caption">Jump directly to queues needing supervision</div>
            </div>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Link to="/enquiries?unassigned=true" className="quick-action-row">
              <span>Assign unassigned enquiries</span>
              <span className="badge badge-warning tabular">{data.unassigned_enquiries}</span>
            </Link>
            <Link to="/follow-ups?bucket=overdue" className="quick-action-row quick-action-row--danger">
              <span>Review overdue follow-ups</span>
              <span className="badge badge-danger tabular">{data.overdue_follow_ups}</span>
            </Link>
            <Link to="/enquiries?unattended=true" className="quick-action-row quick-action-row--danger">
              <span>Reassign unattended leads</span>
              <span className="badge badge-danger tabular">{data.unattended_enquiries}</span>
            </Link>
            <Link to="/admissions" className="quick-action-row">
              <span>Inspect confirmed admissions</span>
              <span className="badge badge-confirmed tabular">{data.confirmed_admissions}</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Counsellor Workload</h2>
            <div className="card-caption">Click any counsellor name to view their assigned enquiries</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Counsellor</th>
                <th>Assigned Enquiries</th>
                <th>Open Enquiries</th>
                <th>Confirmed Admissions</th>
                <th>Overdue Follow-ups</th>
                <th>Unattended</th>
                <th>Conversion Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.counsellor_workload.map((c) => {
                const rate = c.total_enquiries > 0
                  ? Math.round((c.confirmed_admissions / c.total_enquiries) * 100)
                  : 0;
                return (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/enquiries?assigned_counsellor=${c.id}`} className="table-person" style={{ textDecoration: "none" }}>
                        <span className="ef-avatar-sm" aria-hidden="true">{initialsOf(c.full_name)}</span>
                        <strong style={{ color: "var(--navy)" }}>{c.full_name}</strong>
                      </Link>
                    </td>
                    <td className="tabular" style={{ fontWeight: 600 }}>{c.total_enquiries}</td>
                    <td className="tabular">{c.open_enquiries}</td>
                    <td className="tabular" style={{ color: "var(--green-dark)", fontWeight: 700 }}>
                      {c.confirmed_admissions}
                    </td>
                    <td className="tabular">
                      {c.overdue_follow_ups > 0 ? (
                        <StatusBadge value="OVERDUE" label={`${c.overdue_follow_ups}`} />
                      ) : (
                        <span style={{ color: "var(--text-disabled)" }}>0</span>
                      )}
                    </td>
                    <td className="tabular">{c.unattended_enquiries}</td>
                    <td>
                      <div className="conv-cell">
                        <div className="conv-mini-track" aria-hidden="true">
                          <div
                            className="conv-mini-fill"
                            style={{ width: `${Math.min(100, Number(c.conversion_rate ?? rate))}%` }}
                          />
                        </div>
                        <span className="tabular conv-mini-val">{c.conversion_rate ?? rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Enquiries</h2>
              <div className="card-caption">Latest leads in the team register</div>
            </div>
            <Link to="/enquiries" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="table-wrap">
            {recentEnquiries.length === 0 ? (
              <div className="empty-state">No enquiries found.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Counsellor</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnquiries.map((e) => (
                    <tr key={e.id}>
                      <td><Link to={`/enquiries/${e.id}`} className="code-pill">{e.enquiry_code}</Link></td>
                      <td>
                        {e.student_name}
                        <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{e.course_name}</div>
                      </td>
                      <td>{e.assigned_counsellor_name || <span className="badge badge-warning">Unassigned</span>}</td>
                      <td><StatusBadge value={e.status} label={e.status_display} /></td>
                      <td style={{ whiteSpace: "nowrap" }}>{formatDate(e.enquiry_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Upcoming Follow-ups</h2>
              <div className="card-caption">Scheduled team callbacks coming up next</div>
            </div>
            <Link to="/follow-ups?bucket=upcoming" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body">
            {upcomingFollowUps.length === 0 ? (
              <div className="empty-state">No upcoming follow-ups scheduled.</div>
            ) : (
              <div className="timeline">
                {upcomingFollowUps.map((fu) => (
                  <div className="timeline-item" key={fu.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <Link to={`/enquiries/${fu.enquiry}`}>
                        <strong>{fu.student_name}</strong>
                      </Link>
                      <StatusBadge value="PENDING" />
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3 }}>
                      {fu.assigned_to_name} • {formatDateTime(fu.scheduled_for)}
                    </div>
                    {fu.purpose && (
                      <div style={{ fontSize: 12.5, marginTop: 4 }}>{fu.purpose}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
