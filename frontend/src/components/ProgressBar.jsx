export default function ProgressBar({ items, color = "var(--grad-blue)" }) {
  const maxVal = Math.max(1, ...items.map((item) => item.count || 0));
  const total = items.reduce((sum, item) => sum + (item.count || 0), 0);

  return (
    <div className="bar-list">
      {items.map((item) => {
        const count = item.count || 0;
        const pct = Math.round((count / maxVal) * 100);
        const share = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div className="bar-row" key={item.label}>
            <div className="bar-meta">
              <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>
                {item.label}
              </span>
              <span className="tabular" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{share}%</span>
                <strong style={{ color: "var(--text-heading)" }}>{count}</strong>
              </span>
            </div>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: `${pct}%`, background: item.color || color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
