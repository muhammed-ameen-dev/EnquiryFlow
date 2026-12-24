export default function StatCard({ label, value, hint, accent = "primary", icon = null, featured = false }) {
  return (
    <div className={`stat-card accent-${accent}${featured ? " stat-card--featured" : ""}`}>
      <div className="stat-card-top">
        <div className="stat-label">{label}</div>
        {icon && <div className="stat-icon" aria-hidden="true">{icon}</div>}
      </div>
      <div className="stat-value tabular">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}
