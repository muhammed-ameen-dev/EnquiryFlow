import { useEffect, useState } from "react";
import AlertBanner from "../../components/AlertBanner";
import CollectionDonut from "../../components/CollectionDonut";
import PipelineBarChart from "../../components/PipelineBarChart";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { dashboardAPI } from "../../services/endpoints";
import { formatINR, getApiErrorMessage } from "../../utils/formatters";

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
  return `${part}, ${name || "Director"}`;
}

function getTodayLabel() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DirectorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardAPI
      .director()
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state">Loading executive overview...</div>;

  const totalValue = Number(data.confirmed_admission_value || 0);
  const collected = Number(data.total_collected_payments || 0);
  const collectionPct = totalValue > 0 ? Math.round((collected / totalValue) * 100) : 0;
  const openPipeline = data.counsellor_performance.reduce(
    (sum, c) => sum + Number(c.open_enquiries || 0),
    0
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{getGreeting(user?.first_name)}</h1>
          <p className="page-subtitle">
            Executive Overview • {getTodayLabel()}
          </p>
        </div>
        <span className="badge badge-blue">
          <span className="badge-dot" aria-hidden="true" />
          Read-Only Executive View
        </span>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Enquiries"
          value={data.total_enquiries}
          hint={`${openPipeline} currently active across team`}
          accent="primary"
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
          label="Conversion Rate"
          value={`${data.conversion_rate}%`}
          hint="Confirmed ÷ Total Enquiries"
          accent="purple"
          icon={I.trend}
        />
        <StatCard
          label="Pending Follow-ups"
          value={data.pending_follow_ups}
          hint={`${data.overdue_follow_ups} overdue • ${data.unattended_enquiries} unattended`}
          accent={data.overdue_follow_ups > 0 ? "danger" : "warning"}
          icon={I.clock}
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
              <h2 className="card-title">Enquiry Pipeline Overview</h2>
              <div className="card-caption">Live distribution across every enquiry status</div>
            </div>
          </div>
          <div className="card-body">
            <PipelineBarChart items={data.status_breakdown} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Fee Collection Overview</h2>
              <div className="card-caption">Committed admission fees vs. collected payments</div>
            </div>
          </div>
          <div className="card-body">
            <CollectionDonut
              totalValue={data.confirmed_admission_value}
              collected={data.total_collected_payments}
              outstanding={data.outstanding_fees}
            />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Enquiry Sources</h2>
              <div className="card-caption">Walk-in, phone, website &amp; referral breakdown</div>
            </div>
          </div>
          <div className="card-body">
            <ProgressBar items={data.source_breakdown} color="var(--grad-purple)" />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Operational Health Summary</h2>
              <div className="card-caption">Key supervision signals from live records</div>
            </div>
          </div>
          <div className="card-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="quick-action-row" style={{ cursor: "default" }}>
              <span>Admission conversion rate</span>
              <span className="badge badge-purple tabular">{data.conversion_rate}%</span>
            </div>
            <div className="quick-action-row" style={{ cursor: "default" }}>
              <span>Fee collection rate</span>
              <span className="badge badge-success tabular">{collectionPct}%</span>
            </div>
            <div className="quick-action-row" style={{ cursor: "default" }}>
              <span>Overdue follow-ups needing attention</span>
              <span className={`badge tabular ${data.overdue_follow_ups > 0 ? "badge-danger" : "badge-success"}`}>
                {data.overdue_follow_ups}
              </span>
            </div>
            <div className="quick-action-row" style={{ cursor: "default" }}>
              <span>Unattended enquiries across team</span>
              <span className={`badge tabular ${data.unattended_enquiries > 0 ? "badge-warning" : "badge-success"}`}>
                {data.unattended_enquiries}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Counsellor Performance Comparison</h2>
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
                    <strong style={{ color: "var(--text-heading)" }}>{c.full_name}</strong>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{c.username}</div>
                  </td>
                  <td>
                    <StatusBadge value={c.is_active ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="tabular">{c.total_enquiries}</td>
                  <td className="tabular">{c.open_enquiries}</td>
                  <td className="tabular">
                    <strong style={{ color: "var(--green)" }}>{c.confirmed_admissions}</strong>
                  </td>
                  <td className="tabular">
                    {c.overdue_follow_ups > 0 ? (
                      <StatusBadge value="OVERDUE" label={`${c.overdue_follow_ups}`} />
                    ) : (
                      0
                    )}
                  </td>
                  <td className="tabular">{c.pending_follow_ups}</td>
                  <td className="tabular">{c.unattended_enquiries}</td>
                  <td className="tabular" style={{ fontWeight: 600, color: "var(--blue-light)" }}>
                    {c.conversion_rate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
