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
  const peakBucket = buckets.reduce((best, b) => (b.count > best.count ? b : best), buckets[0]);
  const width = 560;
  const height = 224;
  const padL = 38;
  const padR = 16;
  const padT = 26;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const step = chartW / buckets.length;
  const barW = buckets.length === 1 ? 76 : Math.min(54, step * 0.56);
  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="vchart-wrap">
      {hovered ? (
        <div className="vchart-tooltip tabular">
          <span className="vchart-tooltip-dot" style={{ background: "#38BDF8" }} aria-hidden="true" />
          <strong>{hovered.label}</strong>: {hovered.count} {label.toLowerCase()}
        </div>
      ) : (
        <div className="vchart-meta-pill tabular">
          Peak: <strong>{peakBucket.label}</strong> ({peakBucket.count})
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label={`Monthly ${label.toLowerCase()} chart`}
      >
        <defs>
          <linearGradient id="ef-monthly-bar-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="1" />
            <stop offset="48%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="ef-monthly-bar-active" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="1" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="1" />
            <stop offset="100%" stopColor="#1D4ED8" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="ef-monthly-area-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect x={padL} y={padT} width={chartW} height={chartH} rx="10" fill="url(#ef-monthly-area-bg)" />

        {gridTicks.map((t) => {
          const y = padT + chartH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={t === 0 ? "#CBD5E1" : "#DCE7F5"}
                strokeWidth="1"
                strokeDasharray={t === 0 ? undefined : "4 4"}
              />
              <text x={padL - 10} y={y + 4} textAnchor="end" fill="#64748B" fontSize="10.5" fontWeight="500">
                {Math.round(maxCount * t)}
              </text>
            </g>
          );
        })}

        {buckets.map((b, idx) => {
          const bh = Math.max(6, (b.count / maxCount) * chartH);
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
                x={x - 6}
                y={padT}
                width={barW + 12}
                height={chartH}
                rx="10"
                fill="#DBEAFE"
                opacity={isActive ? 0.55 : buckets.length === 1 ? 0.35 : 0}
                style={{ transition: "opacity 0.16s ease" }}
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx="9"
                fill={isActive ? "url(#ef-monthly-bar-active)" : "url(#ef-monthly-bar-grad)"}
                opacity={hovered && !isActive ? 0.48 : 1}
                style={{ transition: "opacity 0.16s ease" }}
              />
              <rect x={x + barW / 2 - 16} y={y - 23} width="32" height="18" rx="9" fill="#172554" />
              <text x={x + barW / 2} y={y - 10} textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="700">
                {b.count}
              </text>
              <text x={x + barW / 2} y={height - 11} textAnchor="middle" fill={isActive ? "#172554" : "#536580"} fontSize="11" fontWeight={isActive ? "700" : "600"}>
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
