import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import CollectionDonut from "../../components/CollectionDonut";
import MonthlyTrendChart from "../../components/MonthlyTrendChart";
import PipelineBarChart from "../../components/PipelineBarChart";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { admissionsAPI, dashboardAPI, enquiriesAPI } from "../../services/endpoints";
import { formatDate, formatINR, getApiErrorMessage } from "../../utils/formatters";

const I = {
  users: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>,
  trend: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  clock: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></svg>,
  card: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>,
};

function getGreeting(name) {
  const hr = new Date().getHours();
  const part = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  return `${part}, ${name || "Director"}.`;
}

function initialsOf(name) {
  return (name || "C")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export default function DirectorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      dashboardAPI.director(),
      enquiriesAPI.list().catch(() => ({ data: [] })),
      admissionsAPI.list().catch(() => ({ data: [] })),
    ])
      .then(([dashRes, enqRes, admRes]) => {
        setData(dashRes.data);
        setEnquiries(enqRes.data || []);
        setAdmissions(admRes.data || []);
      })
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state loading-state">Loading executive overview...</div>;

  const totalValue = Number(data.confirmed_admission_value || 0);
  const collected = Number(data.total_collected_payments || 0);
  const collectionPct = totalValue > 0 ? Math.round((collected / totalValue) * 100) : 0;
  const openPipeline = data.counsellor_performance.reduce(
    (sum, c) => sum + Number(c.open_enquiries || 0),
    0
  );
  const recentEnquiries = enquiries.slice(0, 5);
  const recentAdmissions = admissions.slice(0, 5);

  return (
    <div>
      <div className="dashboard-hero">
        <div className="dashboard-hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Executive Overview • Read-Only
          </div>
          <h1 className="dashboard-hero-title">{getGreeting(user?.first_name || user?.full_name)}</h1>
          <p className="dashboard-hero-subtitle">
            Monitor institute-wide enquiries, admission conversions, counsellor performance, and fee collections.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <Link to="/payments" className="btn hero-btn-ghost">
            Fee Ledger
          </Link>
          <Link to="/enquiries" className="btn hero-btn-white">
            Explore Enquiries →
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Enquiries"
          value={data.total_enquiries}
          hint={`${openPipeline} currently active`}
          accent="primary"
          featured
          icon={I.users}
        />
        <StatCard
          label="Confirmed Admissions"
          value={data.confirmed_admissions}
          hint="Converted from enquiries"
          accent="success"
          icon={I.check}
        />
        <StatCard
          label="Pending Follow-ups"
          value={data.pending_follow_ups}
          hint={`${data.overdue_follow_ups} overdue • ${data.unattended_enquiries} unattended`}
          accent={data.overdue_follow_ups > 0 ? "danger" : "warning"}
          icon={I.clock}
        />
        <StatCard
          label="Conversion Rate"
          value={`${data.conversion_rate}%`}
          hint="Confirmed ÷ Total Enquiries"
          accent="indigo"
          icon={I.trend}
        />
      </div>

      <div className="grid-3">
        <StatCard
          label="Admission Value"
          value={formatINR(data.confirmed_admission_value)}
          hint="Total agreed course fees"
          accent="primary"
          icon={I.card}
        />
        <StatCard
          label="Collected Payments"
          value={formatINR(data.total_collected_payments)}
          hint={`${collectionPct}% of confirmed admission value`}
          accent="success"
          icon={I.check}
        />
        <StatCard
          label="Outstanding Fees"
          value={formatINR(data.outstanding_fees)}
          hint="Admission value minus collected"
          accent="warning"
          icon={I.clock}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Enquiry Pipeline</h2>
              <div className="card-caption">Live count across all seven enquiry statuses</div>
            </div>
            <Link to="/enquiries" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="card-body">
            <PipelineBarChart items={data.status_breakdown} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Monthly Enquiries</h2>
              <div className="card-caption">Grouped by actual enquiry registration dates</div>
            </div>
          </div>
          <div className="card-body">
            <MonthlyTrendChart enquiries={enquiries} color="#2563EB" label="Enquiries" />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Fee Collection Overview</h2>
              <div className="card-caption">Committed fees vs. actual payments collected</div>
            </div>
            <Link to="/payments" className="btn btn-secondary btn-sm">
              Ledger
            </Link>
          </div>
          <div className="card-body">
            <CollectionDonut
              totalValue={data.confirmed_admission_value}
              collected={data.total_collected_payments}
              outstanding={data.outstanding_fees}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Enquiry Sources</h2>
              <div className="card-caption">Walk-in, phone, website &amp; referral breakdown</div>
            </div>
          </div>
          <div className="card-body">
            <ProgressBar items={data.source_breakdown} color="var(--blue)" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Counsellor Performance</h2>
            <div className="card-caption">Individual assignment volume, conversions, and follow-up discipline</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Counsellor</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Open</th>
                <th>Confirmed</th>
                <th>Overdue FU</th>
                <th>Pending FU</th>
                <th>Unattended</th>
                <th>Conversion</th>
              </tr>
            </thead>
            <tbody>
              {data.counsellor_performance.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="table-person">
                      <span className="ef-avatar-sm" aria-hidden="true">{initialsOf(c.full_name)}</span>
                      <div>
                        <strong style={{ color: "var(--navy)" }}>{c.full_name}</strong>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{c.username}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <StatusBadge value={c.is_active ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="tabular" style={{ fontWeight: 600 }}>{c.total_enquiries}</td>
                  <td className="tabular">{c.open_enquiries}</td>
                  <td className="tabular">
                    <strong style={{ color: "var(--green-dark)" }}>{c.confirmed_admissions}</strong>
                  </td>
                  <td className="tabular">
                    {c.overdue_follow_ups > 0 ? (
                      <StatusBadge value="OVERDUE" label={`${c.overdue_follow_ups}`} />
                    ) : (
                      <span style={{ color: "var(--text-disabled)" }}>0</span>
                    )}
                  </td>
                  <td className="tabular">{c.pending_follow_ups}</td>
                  <td className="tabular">{c.unattended_enquiries}</td>
                  <td>
                    <div className="conv-cell">
                      <div className="conv-mini-track" aria-hidden="true">
                        <div
                          className="conv-mini-fill"
                          style={{ width: `${Math.min(100, Number(c.conversion_rate || 0))}%` }}
                        />
                      </div>
                      <span className="tabular conv-mini-val">{c.conversion_rate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Enquiries</h2>
              <div className="card-caption">Latest leads registered across the institute</div>
            </div>
            <Link to="/enquiries" className="btn btn-secondary btn-sm">
              All Enquiries
            </Link>
          </div>
          <div className="table-wrap">
            {recentEnquiries.length === 0 ? (
              <div className="empty-state">No enquiries registered yet.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Course</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnquiries.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <Link to={`/enquiries/${e.id}`} className="code-pill">{e.enquiry_code}</Link>
                      </td>
                      <td>
                        {e.student_name}
                        <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                          {e.assigned_counsellor_name || "Unassigned"}
                        </div>
                      </td>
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

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Admissions</h2>
              <div className="card-caption">Latest confirmed enrolments and fee status</div>
            </div>
            <Link to="/admissions" className="btn btn-secondary btn-sm">
              All Admissions
            </Link>
          </div>
          <div className="table-wrap">
            {recentAdmissions.length === 0 ? (
              <div className="empty-state">No confirmed admissions yet.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Student</th>
                    <th>Agreed Fee</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAdmissions.map((a) => (
                    <tr key={a.id}>
                      <td><span className="code-pill code-pill--navy">{a.admission_ref}</span></td>
                      <td>
                        {a.student_name}
                        <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{a.course_name}</div>
                      </td>
                      <td className="tabular" style={{ fontWeight: 600 }}>{formatINR(a.agreed_fee)}</td>
                      <td><StatusBadge value={a.payment_status} /></td>
                      <td style={{ whiteSpace: "nowrap" }}>{formatDate(a.admission_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
