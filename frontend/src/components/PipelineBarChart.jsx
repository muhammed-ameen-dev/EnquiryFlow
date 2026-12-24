import { useState } from "react";

const STATUS_PALETTE = {
  NEW: { top: "#38BDF8", bottom: "#0284C7" },
  CONTACTED: { top: "#3B82F6", bottom: "#1E40AF" },
  INTERESTED: { top: "#34D399", bottom: "#059669" },
  FOLLOW_UP_REQUIRED: { top: "#FBBF24", bottom: "#D97706" },
  NOT_INTERESTED: { top: "#CBD5E1", bottom: "#64748B" },
  LOST: { top: "#F87171", bottom: "#DC2626" },
  ADMISSION_CONFIRMED: { top: "#22C55E", bottom: "#15803D" },
};

const SHORT_LABELS = {
  NEW: "New",
  CONTACTED: "Contacted",
  FOLLOW_UP_REQUIRED: "Follow-up",
  INTERESTED: "Interested",
  ADMISSION_CONFIRMED: "Confirmed",
  NOT_INTERESTED: "Not Int.",
  LOST: "Lost",
};

export default function PipelineBarChart({ items = [] }) {
  const [hovered, setHovered] = useState(null);
  const total = items.reduce((s, i) => s + (i.count || 0), 0);
  const maxCount = Math.max(1, ...items.map((i) => i.count || 0));

  if (!items.length || total === 0) {
    return <div className="empty-state">No enquiry pipeline data available yet.</div>;
  }

  const width = 560;
  const height = 224;
  const padL = 36;
  const padR = 12;
  const padT = 26;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const step = chartW / items.length;
  const barW = Math.min(46, step * 0.56);
  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="vchart-wrap">
      {hovered ? (
        <div className="vchart-tooltip tabular">
          <span
            className="vchart-tooltip-dot"
            style={{ background: (STATUS_PALETTE[hovered.status] || STATUS_PALETTE.CONTACTED).top }}
            aria-hidden="true"
          />
          <strong>{hovered.label}</strong>: {hovered.count} ({Math.round((hovered.count / total) * 100)}%)
        </div>
      ) : (
        <div className="vchart-meta-pill tabular">
          Total Pipeline: <strong>{total}</strong>
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Enquiry pipeline distribution bar chart"
      >
        <defs>
          {items.map((item) => {
            const pal = STATUS_PALETTE[item.status] || STATUS_PALETTE.CONTACTED;
            return (
              <linearGradient key={item.status} id={`ef-pipe-${item.status}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={pal.top} />
                <stop offset="100%" stopColor={pal.bottom} />
              </linearGradient>
            );
          })}
        </defs>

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
              <text x={padL - 9} y={y + 4} textAnchor="end" fill="#64748B" fontSize="10.5" fontWeight="500">
                {Math.round(maxCount * t)}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const count = item.count || 0;
          const bh = Math.max(count > 0 ? 6 : 0, (count / maxCount) * chartH);
          const x = padL + idx * step + (step - barW) / 2;
          const y = padT + chartH - bh;
          const isActive = hovered?.status === item.status;

          return (
            <g
              key={item.status || item.label}
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={padL + idx * step + 3}
                y={padT}
                width={Math.max(0, step - 6)}
                height={chartH}
                rx="8"
                fill="#EFF6FF"
                opacity={isActive ? 0.9 : 0}
                style={{ transition: "opacity 0.16s ease" }}
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx="8"
                fill={`url(#ef-pipe-${item.status})`}
                opacity={hovered && !isActive ? 0.38 : 1}
                style={{ transition: "opacity 0.16s ease" }}
              />
              {count > 0 && (
                <text x={x + barW / 2} y={y - 7} textAnchor="middle" fill="#172554" fontSize="11.5" fontWeight="700">
                  {count}
                </text>
              )}
              <text x={x + barW / 2} y={height - 11} textAnchor="middle" fill={isActive ? "#172554" : "#536580"} fontSize="10.5" fontWeight={isActive ? "700" : "500"}>
                {SHORT_LABELS[item.status] || item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
