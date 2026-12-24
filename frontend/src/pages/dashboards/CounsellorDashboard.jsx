import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { dashboardAPI, enquiriesAPI } from "../../services/endpoints";
import { formatDate, formatDateTime, getApiErrorMessage } from "../../utils/formatters";

const I = {
  lead: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>,
  star: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>,
  clock: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>,
};

export default function CounsellorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [myRecent, setMyRecent] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      dashboardAPI.counsellor(),
      enquiriesAPI.list().catch(() => ({ data: [] })),
    ])
      .then(([dashRes, enqRes]) => {
        setData(dashRes.data);
        setMyRecent((enqRes.data || []).slice(0, 5));
      })
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state loading-state">Loading your workspace...</div>;

  return (
    <div>
      <div className="dashboard-hero">
        <div className="dashboard-hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Counsellor Workspace
          </div>
          <h1 className="dashboard-hero-title">Welcome, {user?.first_name || user?.full_name}.</h1>
          <p className="dashboard-hero-subtitle">
            Focus on your assigned enquiries, timely callbacks, and converting interested students into admissions.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <Link to="/follow-ups?bucket=overdue" className="btn hero-btn-ghost">
            Overdue ({data.overdue_follow_ups_count})
          </Link>
          <Link to="/enquiries?new=true" className="btn hero-btn-white">
            + Add Enquiry
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="My Enquiries"
          value={data.my_assigned}
          hint={`${data.my_new} new • ${data.my_interested} interested`}
          accent="primary"
          featured
          icon={I.lead}
        />
        <StatCard
          label="Interested Leads"
          value={data.my_interested}
          hint="Ready for conversion"
          accent="success"
          icon={I.star}
        />
        <StatCard
          label="Follow-ups Due"
          value={data.upcoming_follow_ups_count + data.overdue_follow_ups_count}
          hint={`${data.overdue_follow_ups_count} overdue • ${data.upcoming_follow_ups_count} upcoming`}
          accent={data.overdue_follow_ups_count > 0 ? "danger" : "warning"}
          icon={I.clock}
        />
        <StatCard
          label="Confirmed Admissions"
          value={data.my_confirmed}
          hint="Successfully converted"
          accent="indigo"
          icon={I.check}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Overdue Follow-ups ({data.overdue_follow_ups_count})</h2>
              <div className="card-caption">Callbacks past their scheduled time</div>
            </div>
            <Link to="/follow-ups?bucket=overdue" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body">
            {data.overdue_follow_ups.length === 0 ? (
              <div className="empty-state">No overdue follow-ups. Everything is on track.</div>
            ) : (
              <div className="timeline">
                {data.overdue_follow_ups.map((fu) => (
                  <div className="timeline-item overdue" key={fu.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <Link to={`/enquiries/${fu.enquiry}`}>
                        <strong>
                          {fu.enquiry_code} — {fu.student_name}
                        </strong>
                      </Link>
                      <StatusBadge value="OVERDUE" />
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                      {fu.course_name} • {fu.mode_display} • Due {formatDateTime(fu.scheduled_for)}
                    </div>
                    {fu.purpose && (
                      <div style={{ fontSize: 12.5, marginTop: 5 }}>{fu.purpose}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Upcoming Follow-ups ({data.upcoming_follow_ups_count})</h2>
              <div className="card-caption">Scheduled callbacks coming up next</div>
            </div>
            <Link to="/follow-ups?bucket=upcoming" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body">
            {data.upcoming_follow_ups.length === 0 ? (
              <div className="empty-state">No upcoming follow-ups scheduled yet.</div>
            ) : (
              <div className="timeline">
                {data.upcoming_follow_ups.map((fu) => (
                  <div className="timeline-item" key={fu.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                      <Link to={`/enquiries/${fu.enquiry}`}>
                        <strong>
                          {fu.enquiry_code} — {fu.student_name}
                        </strong>
                      </Link>
                      <StatusBadge value="PENDING" />
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                      {fu.course_name} • {fu.mode_display} • {formatDateTime(fu.scheduled_for)}
                    </div>
                    {fu.purpose && (
                      <div style={{ fontSize: 12.5, marginTop: 5 }}>{fu.purpose}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">My Recent Enquiries</h2>
            <div className="card-caption">Your latest assigned student and parent enquiries</div>
          </div>
          <Link to="/enquiries" className="btn btn-secondary btn-sm">
            Open All
          </Link>
        </div>
        <div className="table-wrap">
          {myRecent.length === 0 ? (
            <div className="empty-state">No enquiries assigned to you yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Phone</th>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {myRecent.map((e) => (
                  <tr key={e.id}>
                    <td><Link to={`/enquiries/${e.id}`} className="code-pill">{e.enquiry_code}</Link></td>
                    <td>{e.student_name}</td>
                    <td className="tabular">{e.phone}</td>
                    <td>{e.course_name}</td>
                    <td><StatusBadge value={e.status} label={e.status_display} /></td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatDate(e.enquiry_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
