import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { dashboardAPI } from "../../services/endpoints";
import { formatDateTime, getApiErrorMessage } from "../../utils/formatters";

export default function CounsellorDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardAPI
      .counsellor()
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state">Loading your dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Counsellor Dashboard</h1>
          <p className="page-subtitle">
            Focus on your assigned enquiries, upcoming callbacks, and overdue follow-ups.
          </p>
        </div>
        <Link to="/enquiries" className="btn btn-primary">
          Open My Enquiries
        </Link>
      </div>

      <div className="stats-grid">
        <StatCard label="Assigned Enquiries" value={data.my_assigned} accent="primary" />
        <StatCard label="New" value={data.my_new} hint="Needs first contact" accent="purple" />
        <StatCard label="Interested" value={data.my_interested} hint="Ready for admission conversion" accent="warning" />
        <StatCard label="Confirmed Admissions" value={data.my_confirmed} accent="success" />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Overdue Follow-ups ({data.overdue_follow_ups_count})
            </h2>
            <Link to="/follow-ups?bucket=overdue" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body">
            {data.overdue_follow_ups.length === 0 ? (
              <div className="empty-state">No overdue follow-ups. Great job!</div>
            ) : (
              <div className="timeline">
                {data.overdue_follow_ups.map((fu) => (
                  <div className="timeline-item overdue" key={fu.id}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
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
                      <div style={{ fontSize: 12.5, marginTop: 4 }}>{fu.purpose}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Upcoming Follow-ups ({data.upcoming_follow_ups_count})
            </h2>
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
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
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
