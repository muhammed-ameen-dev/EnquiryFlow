const BADGE_MAP = {
  // Enquiry statuses
  NEW: { label: "New", cls: "badge-info" },
  CONTACTED: { label: "Contacted", cls: "badge-purple" },
  INTERESTED: { label: "Interested", cls: "badge-warning" },
  FOLLOW_UP_REQUIRED: { label: "Follow-up Required", cls: "badge-warning" },
  NOT_INTERESTED: { label: "Not Interested", cls: "badge-neutral" },
  LOST: { label: "Lost", cls: "badge-danger" },
  ADMISSION_CONFIRMED: { label: "Admission Confirmed", cls: "badge-success" },
  // Follow-up statuses
  PENDING: { label: "Pending", cls: "badge-warning" },
  COMPLETED: { label: "Completed", cls: "badge-success" },
  MISSED: { label: "Missed", cls: "badge-danger" },
  CANCELLED: { label: "Cancelled", cls: "badge-neutral" },
  OVERDUE: { label: "Overdue", cls: "badge-danger" },
  // Payment statuses
  UNPAID: { label: "Unpaid", cls: "badge-danger" },
  PARTIAL: { label: "Partial", cls: "badge-warning" },
  PAID: { label: "Paid", cls: "badge-success" },
  // User active
  ACTIVE: { label: "Active", cls: "badge-success" },
  INACTIVE: { label: "Inactive", cls: "badge-neutral" },
};

export default function StatusBadge({ value, label }) {
  const entry = BADGE_MAP[value] || { label: label || value, cls: "badge-neutral" };
  return <span className={`badge ${entry.cls}`}>{label || entry.label}</span>;
}
