import { useEffect, useState } from "react";
import AlertBanner from "../components/AlertBanner";
import Modal from "../components/Modal";
import ReceiptModal from "../components/ReceiptModal";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { admissionsAPI } from "../services/endpoints";
import {
  PAYMENT_METHODS,
  formatDate,
  formatINR,
  getApiErrorMessage,
} from "../utils/formatters";

export default function AdmissionsPage() {
  const { user } = useAuth();
  const isAccounts = user.role === "ACCOUNTS";

  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [payFilter, setPayFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selected, setSelected] = useState(null);
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: "",
    method: "UPI",
    transaction_ref: "",
    notes: "",
  });
  const [payError, setPayError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (payFilter) params.payment_status = payFilter;
    admissionsAPI
      .list(params)
      .then((res) => {
        setAdmissions(res.data);
        setError("");
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, payFilter]);

  const openPayModal = (adm) => {
    setPayTarget(adm);
    setPayForm({
      amount: adm.outstanding_balance,
      method: "UPI",
      transaction_ref: "",
      notes: "",
    });
    setPayError("");
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setPayError("");
    setSaving(true);
    try {
      const res = await admissionsAPI.recordPayment(payTarget.id, payForm);
      setNotice(
        `Recorded ${formatINR(res.data.payment.amount)} (${res.data.payment.receipt_no}) for ${payTarget.student_name}.`
      );
      setPayTarget(null);
      load();
    } catch (err) {
      setPayError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Confirmed Admissions</h1>
          <p className="page-subtitle">
            {isAccounts
              ? "Record full or partial admission payments and monitor pending fee balances."
              : "Admissions converted from enquiries with fee snapshots and payment statuses."}
          </p>
        </div>
      </div>

      <AlertBanner type="success" message={notice} onClose={() => setNotice("")} />
      <AlertBanner type="error" message={error} onClose={() => setError("")} />

      <div className="card">
        <div className="filter-bar">
          <input
            className="input"
            style={{ minWidth: 240, flex: 1 }}
            placeholder="Search admission ref, student, phone, course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={payFilter}
            onChange={(e) => setPayFilter(e.target.value)}
          >
            <option value="">All Payment Statuses</option>
            <option value="UNPAID">Pending</option>
            <option value="PARTIAL">Partially Paid</option>
            <option value="PAID">Paid</option>
          </select>
          <span
            className="tabular"
            style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600 }}
          >
            {loading ? "…" : `${admissions.length} admission${admissions.length === 1 ? "" : "s"}`}
          </span>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">Loading admissions...</div>
          ) : admissions.length === 0 ? (
            <div className="empty-state">No confirmed admissions found.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Admission Ref</th>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Counsellor</th>
                  <th>Agreed Fee</th>
                  <th>Paid</th>
                  <th>Outstanding</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {admissions.map((adm) => (
                  <tr key={adm.id}>
                    <td>
                      <strong>{adm.admission_ref}</strong>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                        From {adm.enquiry_code} • {formatDate(adm.admission_date)}
                      </div>
                    </td>
                    <td>
                      <strong>{adm.student_name}</strong>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{adm.phone}</div>
                    </td>
                    <td>{adm.course_name}</td>
                    <td>{adm.counsellor_name}</td>
                    <td className="tabular">{formatINR(adm.agreed_fee)}</td>
                    <td className="tabular" style={{ color: "var(--success)", fontWeight: 600 }}>
                      {formatINR(adm.total_paid)}
                    </td>
                    <td className="tabular" style={{ fontWeight: 600 }}>
                      {formatINR(adm.outstanding_balance)}
                    </td>
                    <td>
                      <StatusBadge value={adm.payment_status} />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelected(adm)}
                        >
                          History ({adm.payments.length})
                        </button>
                        {isAccounts && adm.payment_status !== "PAID" && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => openPayModal(adm)}
                          >
                            Record Payment
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Payment History Modal */}
      <Modal
        open={Boolean(selected)}
        title={selected ? `Payment History — ${selected.admission_ref}` : "Payment History"}
        onClose={() => setSelected(null)}
        maxWidth={640}
      >
        {selected && (
          <>
            <div className="info-grid" style={{ marginBottom: 16 }}>
              <div>
                <div className="info-item-label">Student</div>
                <div className="info-item-value">{selected.student_name}</div>
              </div>
              <div>
                <div className="info-item-label">Agreed Fee</div>
                <div className="info-item-value tabular">{formatINR(selected.agreed_fee)}</div>
              </div>
              <div>
                <div className="info-item-label">Total Paid</div>
                <div className="info-item-value tabular" style={{ color: "var(--success)" }}>
                  {formatINR(selected.total_paid)}
                </div>
              </div>
              <div>
                <div className="info-item-label">Outstanding</div>
                <div className="info-item-value tabular">{formatINR(selected.outstanding_balance)}</div>
              </div>
            </div>

            {selected.payments.length === 0 ? (
              <div className="empty-state">No payments recorded for this admission yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Receipt</th>
                      <th>Date</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Amount</th>
                      <th>Recorded By</th>
                      <th>Receipt View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.payments.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.receipt_no}</strong>
                        </td>
                        <td>{formatDate(p.payment_date)}</td>
                        <td>{p.method_display}</td>
                        <td>{p.transaction_ref || "—"}</td>
                        <td className="tabular" style={{ fontWeight: 600, color: "var(--success)" }}>
                          {formatINR(p.amount)}
                        </td>
                        <td>{p.recorded_by_name}</td>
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
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Record Payment Modal (Accounts Staff Only) */}
      <Modal
        open={Boolean(payTarget)}
        title={payTarget ? `Record Payment — ${payTarget.admission_ref}` : "Record Payment"}
        onClose={() => setPayTarget(null)}
        maxWidth={480}
      >
        {payTarget && (
          <form onSubmit={handleRecordPayment}>
            <AlertBanner type="error" message={payError} />
            <div className="alert alert-info">
              Student: <strong>{payTarget.student_name}</strong> • Outstanding Balance:{" "}
              <strong>{formatINR(payTarget.outstanding_balance)}</strong>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Amount (INR) *</label>
                <input
                  className="input tabular"
                  type="number"
                  step="0.01"
                  min="1"
                  max={payTarget.outstanding_balance}
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Payment Method *</label>
                <select
                  className="select"
                  value={payForm.method}
                  onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field full">
                <label className="form-label">Transaction Reference</label>
                <input
                  className="input"
                  value={payForm.transaction_ref}
                  onChange={(e) => setPayForm({ ...payForm, transaction_ref: e.target.value })}
                  placeholder="UPI / NEFT / POS reference (optional for cash)"
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Notes</label>
                <textarea
                  className="textarea"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  placeholder="e.g. Installment 1"
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setPayTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Recording..." : "Save Payment"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ReceiptModal payment={receiptPayment} onClose={() => setReceiptPayment(null)} />
    </div>
  );
}
