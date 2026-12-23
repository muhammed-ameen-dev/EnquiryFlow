export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length) return `${firstKey}: ${val[0]}`;
    if (typeof val === "string") return `${firstKey}: ${val}`;
  }
  return fallback;
}

export const ROLE_HOME = {
  DIRECTOR: "/dashboard/director",
  ADMIN: "/dashboard/admin",
  ADMISSION_MANAGER: "/dashboard/manager",
  COUNSELLOR: "/dashboard/counsellor",
  ACCOUNTS: "/dashboard/accounts",
};

export const ROLE_OPTIONS = [
  { value: "DIRECTOR", label: "Director" },
  { value: "ADMIN", label: "Admin" },
  { value: "ADMISSION_MANAGER", label: "Admission Manager" },
  { value: "COUNSELLOR", label: "Admission Counsellor" },
  { value: "ACCOUNTS", label: "Accounts Staff" },
];

export const ENQUIRY_STATUSES = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "INTERESTED", label: "Interested" },
  { value: "FOLLOW_UP_REQUIRED", label: "Follow-up Required" },
  { value: "NOT_INTERESTED", label: "Not Interested" },
  { value: "LOST", label: "Lost" },
  { value: "ADMISSION_CONFIRMED", label: "Admission Confirmed" },
];

export const ENQUIRY_SOURCES = [
  { value: "WALK_IN", label: "Walk-in" },
  { value: "PHONE", label: "Phone call" },
  { value: "WEBSITE", label: "Website" },
  { value: "OTHER", label: "Other / Referral" },
];

export const PAYMENT_METHODS = [
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CARD", label: "Card" },
];

export const INTERACTION_CHANNELS = [
  { value: "CALL", label: "Phone Call" },
  { value: "WALK_IN", label: "Walk-in" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "EMAIL", label: "Email" },
  { value: "OTHER", label: "Other" },
];

export const FOLLOW_UP_MODES = [
  { value: "CALL", label: "Phone Call" },
  { value: "WALK_IN", label: "Walk-in" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "OTHER", label: "Other" },
];
