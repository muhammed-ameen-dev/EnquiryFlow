import { useEffect, useState } from "react";
import AlertBanner from "../../components/AlertBanner";
import CollectionDonut from "../../components/CollectionDonut";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { dashboardAPI } from "../../services/endpoints";
import { formatINR, getApiErrorMessage } from "../../utils/formatters";

const PIPELINE_ORDER = [
  { key: "NEW", label: "New", color: "var(--status-slate)" },
  { key: "CONTACTED", label: "Contacted", color: "var(--status-teal)" },
  { key: "FOLLOW_UP_REQUIRED", label: "Follow-up Req.", color: "var(--copper)" },
  { key: "INTERESTED", label: "Interested", color: "var(--status-green)" },
  { key: "ADMISSION_CONFIRMED", label: "Confirmed", color: "var(--forest)" },
];

const I = {
  users: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>,
  trend: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  clock: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></svg>,
  card: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>,
};

function greeting() {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning, Director";
  if (hr < 17) return "Good afternoon, Director";
  return "Good evening, Director";
}

export default function DirectorDashboard() {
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

  const statusMap = Object.fromEntries(data.status_breakdown.map((s) => [s.status, s.count]));
  const maxStage = Math.max(1, ...PIPELINE_ORDER.map((s) => statusMap[s.key] || 0));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting()}</h1>
          <p className="page-subtitle">
            Here&apos;s an overview of your institute&apos;s enquiries, admissions, follow-ups, and fee collections.
          </p>
        </div>
        <span className="badge badge-slate">
          <span className="badge-dot" aria-hidden="true" />
          Read-Only Executive View
        </span>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Enquiries" value={data.total_enquiries} hint="All registered leads" icon={I.users} />
        <StatCard label="Confirmed Admissions" value={data.confirmed_admissions} hint="Converted from enquiries" accent="success" icon={I.check} />
        <StatCard label="Conversion Rate" value={`${data.conversion_rate}%`} hint="Confirmed ÷ Total Enquiries" accent="teal" icon={I.trend} />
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
          accent="neutral"
          icon={I.card}
        />
        <StatCard
          label="Collected Payments"
          value={formatINR(data.total_collected_payments)}
          hint="Actual payments received"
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

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Enquiry Pipeline Overview</h2>
            <div className="card-caption">Live count of enquiries across each active conversion stage.</div>
          </div>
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
              <h2 className="card-title">Fee Collection Overview</h2>
              <div className="card-caption">Committed fees vs. actual payments collected</div>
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

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Enquiry Sources</h2>
              <div className="card-caption">Distribution across walk-in, phone, website &amp; referrals</div>
            </div>
          </div>
          <div className="card-body">
            <ProgressBar items={data.source_breakdown} color="var(--forest)" />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Counsellor Performance Comparison</h2>
            <div className="card-caption">Individual assignment volume, conversions, and pending follow-ups</div>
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
                <th>Conversion</th>
                <th>Pending FU</th>
                <th>Overdue FU</th>
                <th>Unattended</th>
              </tr>
            </thead>
            <tbody>
              {data.counsellor_performance.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.full_name}</strong>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{c.username}</div>
                  </td>
                  <td>
                    <StatusBadge value={c.is_active ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td className="tabular">{c.total_enquiries}</td>
                  <td className="tabular">{c.open_enquiries}</td>
                  <td className="tabular">
                    <strong style={{ color: "var(--forest)" }}>{c.confirmed_admissions}</strong>
                  </td>
                  <td className="tabular" style={{ fontWeight: 600 }}>{c.conversion_rate}%</td>
                  <td className="tabular">{c.pending_follow_ups}</td>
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
    </div>
  );
}
