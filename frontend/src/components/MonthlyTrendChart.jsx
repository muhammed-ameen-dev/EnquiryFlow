import { useMemo, useState } from "react";

export default function MonthlyTrendChart({ enquiries = [], color = "#2563EB", label = "Enquiries" }) {
  const [hovered, setHovered] = useState(null);

  const buckets = useMemo(() => {
    const map = new Map();
    for (const item of enquiries) {
      const raw = item.enquiry_date || item.admission_date || item.created_at;
      if (!raw) continue;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const lbl = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      if (!map.has(key)) {
        map.set(key, { key, label: lbl, count: 0 });
      }
      map.get(key).count += 1;
    }
    return Array.from(map.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-6);
  }, [enquiries]);

  if (!buckets.length) {
    return <div className="empty-state">No dated records available for monthly trend yet.</div>;
  }

  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  const width = 560;
  const height = 220;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const step = chartW / buckets.length;
  const barW = Math.min(48, step * 0.52);
  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="vchart-wrap">
      {hovered && (
        <div className="vchart-tooltip tabular">
          <strong>{hovered.label}</strong>: {hovered.count} {label.toLowerCase()}
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label={`Monthly ${label.toLowerCase()} chart`}
      >
        {gridTicks.map((t) => {
          const y = padT + chartH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#64748B" fontSize="10.5">
                {Math.round(maxCount * t)}
              </text>
            </g>
          );
        })}

        {buckets.map((b, idx) => {
          const bh = Math.max(4, (b.count / maxCount) * chartH);
          const x = padL + idx * step + (step - barW) / 2;
          const y = padT + chartH - bh;
          const isActive = hovered?.key === b.key;

          return (
            <g
              key={b.key}
              onMouseEnter={() => setHovered(b)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx="5"
                fill={color}
                opacity={hovered && !isActive ? 0.5 : 0.94}
              />
              <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill="#172033" fontSize="11" fontWeight="600">
                {b.count}
              </text>
              <text x={x + barW / 2} y={height - 12} textAnchor="middle" fill="#64748B" fontSize="10.5">
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
