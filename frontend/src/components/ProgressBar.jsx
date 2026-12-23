export default function ProgressBar({ items, color = "var(--primary)" }) {
  const maxVal = Math.max(1, ...items.map((item) => item.count || 0));
  return (
    <div className="bar-list">
      {items.map((item) => {
        const pct = Math.round(((item.count || 0) / maxVal) * 100);
        return (
          <div className="bar-row" key={item.label}>
            <div className="bar-meta">
              <span style={{ color: "var(--text-secondary)", fontWeight: 500 }}>
                {item.label}
              </span>
              <strong className="tabular">{item.count}</strong>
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
