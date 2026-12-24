import { useEffect, useState } from "react";
import AlertBanner from "../components/AlertBanner";
import ReceiptModal from "../components/ReceiptModal";
import { paymentsAPI } from "../services/endpoints";
import {
  PAYMENT_METHODS,
  formatDate,
  formatINR,
  getApiErrorMessage,
} from "../utils/formatters";

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [error, setError] = useState("");
  const [receiptPayment, setReceiptPayment] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (method) params.method = method;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      paymentsAPI
        .list(params)
        .then((res) => {
          setPayments(res.data);
          setError("");
        })
        .catch((err) => setError(getApiErrorMessage(err)))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [search, method, dateFrom, dateTo]);

  const totalShown = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payment History</h1>
          <p className="page-subtitle">
            Immutable ledger of manual admission fee payments collected.
          </p>
        </div>
        <div className="header-actions">
          <span className="badge badge-blue">
            {loading ? "…" : `${payments.length} payment${payments.length === 1 ? "" : "s"}`}
          </span>
          <span className="badge badge-success" style={{ fontSize: 13, padding: "6px 12px" }}>
            <span className="badge-dot" aria-hidden="true" />
            Total Shown: {formatINR(totalShown)}
          </span>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      <div className="card">
        <div className="filter-bar">
          <input
            className="input"
            style={{ minWidth: 240, flex: 1 }}
            placeholder="Search receipt, admission ref, student, transaction ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            className="input"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
          />
          <input
            className="input"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
          />
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading payment ledger...</div>
          ) : payments.length === 0 ? (
            <div className="empty-state">No payments match your filter.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Receipt No</th>
                  <th>Admission Ref</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Recorded By</th>
                  <th>Amount</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.receipt_no}</strong>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{p.admission_ref}</td>
                    <td>{p.student_name}</td>
                    <td>{p.course_name}</td>
                    <td>{p.method_display}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{p.transaction_ref || "—"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatDate(p.payment_date)}</td>
                    <td>{p.recorded_by_name}</td>
                    <td className="tabular" style={{ fontWeight: 600, color: "var(--success)" }}>
                      {formatINR(p.amount)}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setReceiptPayment(p)}
                      >
                        View Receipt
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
