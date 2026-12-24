const BADGE_MAP = {
  // Enquiry statuses — Forest & Sand semantic palette
  NEW: { label: "New", cls: "badge-slate" },
  CONTACTED: { label: "Contacted", cls: "badge-teal" },
  INTERESTED: { label: "Interested", cls: "badge-green" },
  FOLLOW_UP_REQUIRED: { label: "Follow-up Required", cls: "badge-warning" },
  NOT_INTERESTED: { label: "Not Interested", cls: "badge-neutral" },
  LOST: { label: "Lost", cls: "badge-terracotta" },
  ADMISSION_CONFIRMED: { label: "Admission Confirmed", cls: "badge-success" },
  // Follow-up statuses
  PENDING: { label: "Pending", cls: "badge-warning" },
  COMPLETED: { label: "Completed", cls: "badge-success" },
  MISSED: { label: "Missed", cls: "badge-terracotta" },
  CANCELLED: { label: "Cancelled", cls: "badge-neutral" },
  OVERDUE: { label: "Overdue", cls: "badge-danger" },
  // Payment statuses
  UNPAID: { label: "Unpaid", cls: "badge-terracotta" },
  PARTIAL: { label: "Partial", cls: "badge-warning" },
  PAID: { label: "Paid", cls: "badge-success" },
  // User / course active status
  ACTIVE: { label: "Active", cls: "badge-success" },
  INACTIVE: { label: "Inactive", cls: "badge-neutral" },
};

export default function StatusBadge({ value, label }) {
  const entry = BADGE_MAP[value] || { label: label || value, cls: "badge-neutral" };
  return (
    <span className={`badge ${entry.cls}`}>
      <span className="badge-dot" aria-hidden="true" />
      {label || entry.label}
    </span>
  );
}
