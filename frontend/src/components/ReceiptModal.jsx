import Modal from "./Modal";
import { formatDate, formatINR } from "../utils/formatters";

export default function ReceiptModal({ payment, onClose }) {
  if (!payment) return null;

  return (
    <Modal
      open={Boolean(payment)}
      title={`Payment Receipt — ${payment.receipt_no}`}
      onClose={onClose}
      maxWidth={540}
      footer={
        <>
          <button type="button" className="btn btn-secondary no-print" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn-primary no-print"
            onClick={() => window.print()}
          >
            Print Receipt
          </button>
        </>
      }
    >
      <div className="receipt-sheet">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            borderBottom: "2px solid var(--border)",
            paddingBottom: 14,
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>
              EnquiryFlow
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
              Coaching Institute — Admission Fee Receipt
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)", textTransform: "uppercase" }}>
              Receipt No
            </div>
            <strong className="tabular">{payment.receipt_no}</strong>
          </div>
        </div>

        <div className="info-grid" style={{ marginBottom: 16 }}>
          <div>
            <div className="info-item-label">Student</div>
            <div className="info-item-value">{payment.student_name}</div>
          </div>
          <div>
            <div className="info-item-label">Admission Ref</div>
            <div className="info-item-value tabular">{payment.admission_ref}</div>
          </div>
          <div>
            <div className="info-item-label">Course</div>
            <div className="info-item-value">{payment.course_name}</div>
          </div>
          <div>
            <div className="info-item-label">Payment Date</div>
            <div className="info-item-value">{formatDate(payment.payment_date)}</div>
          </div>
          <div>
            <div className="info-item-label">Payment Method</div>
            <div className="info-item-value">{payment.method_display}</div>
          </div>
          <div>
            <div className="info-item-label">Transaction Ref</div>
            <div className="info-item-value">{payment.transaction_ref || "—"}</div>
          </div>
        </div>

        <div
          style={{
            background: "var(--success-bg)",
            border: "1px solid #a7f3d0",
            borderRadius: 10,
            padding: "14px 16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <span style={{ fontWeight: 600, color: "#065f46" }}>Amount Received</span>
          <strong className="tabular" style={{ fontSize: 20, color: "var(--success)" }}>
            {formatINR(payment.amount)}
          </strong>
        </div>

        {payment.notes && (
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 10 }}>
            <strong>Notes:</strong> {payment.notes}
          </div>
        )}

        <div
          style={{
            borderTop: "1px solid var(--border)",
            paddingTop: 10,
            fontSize: 12,
            color: "var(--text-muted)",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>Recorded by: {payment.recorded_by_name}</span>
          <span>Computer-generated receipt</span>
        </div>
      </div>
    </Modal>
  );
}
