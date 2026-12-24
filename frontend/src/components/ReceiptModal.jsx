import BrandLogo from "./BrandLogo";
import Modal from "./Modal";
import { formatDate, formatINR } from "../utils/formatters";

export default function ReceiptModal({ payment, onClose }) {
  if (!payment) return null;

  return (
    <Modal
      open={Boolean(payment)}
      title={`Payment Receipt — ${payment.receipt_no}`}
      onClose={onClose}
      maxWidth={560}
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
            borderBottom: "2px solid var(--navy)",
            paddingBottom: 16,
            marginBottom: 18,
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <BrandLogo size={40} />
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text-heading)", letterSpacing: "-0.02em" }}>
                <span className="brand-word-enquiry">Enquiry</span>
                <span className="brand-word-flow">Flow</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Coaching Institute — Official Admission Fee Receipt
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10.5, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700 }}>
              Receipt No
            </div>
            <strong className="tabular" style={{ fontSize: 15, color: "var(--text-heading)" }}>
              {payment.receipt_no}
            </strong>
          </div>
        </div>

        <div className="info-grid" style={{ marginBottom: 18 }}>
          <div>
            <div className="info-item-label">Student Name</div>
            <div className="info-item-value">{payment.student_name}</div>
          </div>
          <div>
            <div className="info-item-label">Admission Ref</div>
            <div className="info-item-value tabular">{payment.admission_ref}</div>
          </div>
          <div>
            <div className="info-item-label">Course Enrolled</div>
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
            background: "var(--blue-soft)",
            border: "1px solid var(--blue-tint)",
            borderRadius: 10,
            padding: "16px 18px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
          }}
        >
          <span style={{ fontWeight: 600, color: "var(--text-heading)" }}>
            Amount Received
          </span>
          <strong className="tabular" style={{ fontSize: 22, color: "var(--blue)" }}>
            {formatINR(payment.amount)}
          </strong>
        </div>

        {payment.notes && (
          <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 12 }}>
            <strong>Notes:</strong> {payment.notes}
          </div>
        )}

        <div
          style={{
            borderTop: "1px solid var(--border)",
            paddingTop: 12,
            fontSize: 12,
            color: "var(--text-muted)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <span>Recorded by: {payment.recorded_by_name}</span>
          <span>Computer-generated receipt</span>
        </div>
      </div>
    </Modal>
  );
}
