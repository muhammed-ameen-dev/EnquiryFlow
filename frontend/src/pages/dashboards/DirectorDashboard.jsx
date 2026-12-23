import { useEffect, useState } from "react";
import AlertBanner from "../../components/AlertBanner";
import CollectionDonut from "../../components/CollectionDonut";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { dashboardAPI } from "../../services/endpoints";
import { formatINR, getApiErrorMessage } from "../../utils/formatters";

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
  if (!data) return <div className="empty-state">Loading executive dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Director Dashboard</h1>
          <p className="page-subtitle">
            Read-only executive visibility across enquiries, conversions, follow-ups, and admission collections.
          </p>
        </div>
        <span className="badge badge-info">Read-Only Executive View</span>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Enquiries" value={data.total_enquiries} hint="All registered enquiries" accent="primary" />
        <StatCard label="Confirmed Admissions" value={data.confirmed_admissions} hint="Converted from enquiries" accent="success" />
        <StatCard
          label="Conversion Rate"
          value={`${data.conversion_rate}%`}
          hint="Confirmed ÷ Total Enquiries × 100"
          accent="purple"
        />
        <StatCard
          label="Pending Follow-ups"
          value={data.pending_follow_ups}
          hint={`${data.overdue_follow_ups} overdue • ${data.unattended_enquiries} unattended`}
          accent={data.overdue_follow_ups > 0 ? "danger" : "warning"}
        />
      </div>

      <div className="grid-3">
        <StatCard
          label="Confirmed Admission Value"
          value={formatINR(data.confirmed_admission_value)}
          hint="Total agreed course fees (committed)"
          accent="neutral"
        />
        <StatCard
          label="Total Collected Payments"
          value={formatINR(data.total_collected_payments)}
          hint="Actual revenue received to date"
          accent="success"
        />
        <StatCard
          label="Outstanding Fees"
          value={formatINR(data.outstanding_fees)}
          hint="Admission value minus collected"
          accent="warning"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Fee Collection Overview</h2>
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
            <h2 className="card-title">Enquiry Sources</h2>
          </div>
          <div className="card-body">
            <ProgressBar items={data.source_breakdown} color="var(--purple)" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h2 className="card-title">Enquiry Pipeline Distribution</h2>
        </div>
        <div className="card-body">
          <ProgressBar items={data.status_breakdown} color="var(--primary)" />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Counsellor Performance</h2>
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
                    <strong style={{ color: "var(--success)" }}>{c.confirmed_admissions}</strong>
                  </td>
                  <td className="tabular">{c.conversion_rate}%</td>
                  <td className="tabular">{c.pending_follow_ups}</td>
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
  );
}
