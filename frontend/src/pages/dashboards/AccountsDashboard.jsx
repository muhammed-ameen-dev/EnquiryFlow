import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertBanner from "../../components/AlertBanner";
import CollectionDonut from "../../components/CollectionDonut";
import ReceiptModal from "../../components/ReceiptModal";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { admissionsAPI, dashboardAPI } from "../../services/endpoints";
import { formatDate, formatINR, getApiErrorMessage } from "../../utils/formatters";

const I = {
  card: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>,
  check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>,
  clock: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></svg>,
};

export default function AccountsDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [pendingAdmissions, setPendingAdmissions] = useState([]);
  const [error, setError] = useState("");
  const [receiptPayment, setReceiptPayment] = useState(null);

  useEffect(() => {
    Promise.all([
      dashboardAPI.accounts(),
      admissionsAPI.list().catch(() => ({ data: [] })),
    ])
      .then(([dashRes, admRes]) => {
        setData(dashRes.data);
        const pending = (admRes.data || []).filter((a) => a.payment_status !== "PAID").slice(0, 5);
        setPendingAdmissions(pending);
      })
      .catch((err) => setError(getApiErrorMessage(err)));
  }, []);

  if (error) return <AlertBanner type="error" message={error} />;
  if (!data) return <div className="empty-state loading-state">Loading accounts dashboard...</div>;

  return (
    <div>
      <div className="dashboard-hero">
        <div className="dashboard-hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Finance &amp; Accounts
          </div>
          <h1 className="dashboard-hero-title">Accounts &amp; Fee Collections</h1>
          <p className="dashboard-hero-subtitle">
            Welcome, {user?.first_name || user?.full_name}. Record admission payments, manage pending balances, and issue official receipts.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <Link to="/payments" className="btn hero-btn-ghost">
            Payment History
          </Link>
          <Link to="/admissions" className="btn hero-btn-white">
            Record Payments →
          </Link>
        </div>
      </div>

      <div className="grid-3">
        <StatCard
          label="Total Admission Value"
          value={formatINR(data.confirmed_admission_value)}
          hint={`${data.confirmed_admissions_count} confirmed admissions`}
          accent="primary"
          featured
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
          hint="Remaining balance across admissions"
          accent="warning"
          icon={I.clock}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Collection Progress</h2>
              <div className="card-caption">Share of confirmed fees collected to date</div>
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
              <h2 className="card-title">Admission Payment Status</h2>
              <div className="card-caption">Breakdown across confirmed admissions</div>
            </div>
          </div>
          <div className="card-body mini-stats-3">
            <StatCard label="Pending" value={data.unpaid_count} accent="danger" />
            <StatCard label="Partial" value={data.partial_count} accent="warning" />
            <StatCard label="Fully Paid" value={data.paid_count} accent="success" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Pending Balances</h2>
            <div className="card-caption">Confirmed admissions with remaining unpaid fees</div>
          </div>
          <Link to="/admissions" className="btn btn-secondary btn-sm">
            Record Payments
          </Link>
        </div>
        <div className="table-wrap">
          {pendingAdmissions.length === 0 ? (
            <div className="empty-state">All confirmed admissions are fully paid.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Admission Ref</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Agreed Fee</th>
                  <th>Paid</th>
                  <th>Remaining Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pendingAdmissions.map((a) => (
                  <tr key={a.id}>
                    <td><span className="code-pill code-pill--navy">{a.admission_ref}</span></td>
                    <td>{a.student_name}</td>
                    <td>{a.course_name}</td>
                    <td className="tabular">{formatINR(a.agreed_fee)}</td>
                    <td className="tabular" style={{ color: "var(--green-dark)" }}>{formatINR(a.total_paid)}</td>
                    <td className="tabular" style={{ fontWeight: 700, color: "var(--amber-dark)" }}>
                      {formatINR(a.outstanding_balance)}
                    </td>
                    <td><StatusBadge value={a.payment_status} /></td>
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
            <h2 className="card-title">Recent Payments</h2>
            <div className="card-caption">Latest manual fee receipts recorded</div>
          </div>
          <Link to="/payments" className="btn btn-secondary btn-sm">
            Full Ledger
          </Link>
        </div>
        <div className="table-wrap">
          {data.recent_payments.length === 0 ? (
            <div className="empty-state">No payments recorded yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Receipt No</th>
                  <th>Admission</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Method</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="code-pill">{p.receipt_no}</span>
                    </td>
                    <td className="tabular">{p.admission_ref}</td>
                    <td>{p.student_name}</td>
                    <td>{p.course_name}</td>
                    <td>{p.method_display}</td>
                    <td>{formatDate(p.payment_date)}</td>
                    <td className="tabular" style={{ fontWeight: 700, color: "var(--green-dark)" }}>
                      {formatINR(p.amount)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setReceiptPayment(p)}
                      >
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  );
}
