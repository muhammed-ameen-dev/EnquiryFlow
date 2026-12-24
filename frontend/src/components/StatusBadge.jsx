const BADGE_MAP = {
  // Enquiry statuses — Clean Blue semantic palette
  NEW: { label: "New", cls: "badge-blue" },
  CONTACTED: { label: "Contacted", cls: "badge-indigo" },
  INTERESTED: { label: "Interested", cls: "badge-green" },
  FOLLOW_UP_REQUIRED: { label: "Follow-up Required", cls: "badge-warning" },
  NOT_INTERESTED: { label: "Not Interested", cls: "badge-neutral" },
  LOST: { label: "Lost", cls: "badge-danger" },
  ADMISSION_CONFIRMED: { label: "Admission Confirmed", cls: "badge-confirmed" },
  // Follow-up statuses
  PENDING: { label: "Pending", cls: "badge-warning" },
  COMPLETED: { label: "Completed", cls: "badge-green" },
  MISSED: { label: "Missed", cls: "badge-danger" },
  CANCELLED: { label: "Cancelled", cls: "badge-neutral" },
  OVERDUE: { label: "Overdue", cls: "badge-danger" },
  // Payment statuses
  UNPAID: { label: "Pending", cls: "badge-danger" },
  PARTIAL: { label: "Partially Paid", cls: "badge-warning" },
  PAID: { label: "Paid", cls: "badge-green" },
  // User / course active status
  ACTIVE: { label: "Active", cls: "badge-green" },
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
