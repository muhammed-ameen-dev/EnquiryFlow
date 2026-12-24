import { useState } from "react";

const STATUS_COLORS = {
  NEW: "#2563EB",
  CONTACTED: "#4F46E5",
  INTERESTED: "#16A34A",
  FOLLOW_UP_REQUIRED: "#D97706",
  NOT_INTERESTED: "#94A3B8",
  LOST: "#DC2626",
  ADMISSION_CONFIRMED: "#15803D",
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
  const height = 220;
  const padL = 34;
  const padR = 12;
  const padT = 18;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const step = chartW / items.length;
  const barW = Math.min(44, step * 0.56);
  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="vchart-wrap">
      {hovered && (
        <div className="vchart-tooltip tabular">
          <strong>{hovered.label}</strong>: {hovered.count} ({Math.round((hovered.count / total) * 100)}%)
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Enquiry pipeline distribution bar chart"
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

        {items.map((item, idx) => {
          const count = item.count || 0;
          const bh = Math.max(count > 0 ? 4 : 0, (count / maxCount) * chartH);
          const x = padL + idx * step + (step - barW) / 2;
          const y = padT + chartH - bh;
          const fill = STATUS_COLORS[item.status] || "#2563EB";
          const isActive = hovered?.status === item.status;

          return (
            <g
              key={item.status || item.label}
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={bh}
                rx="5"
                fill={fill}
                opacity={hovered && !isActive ? 0.45 : 0.94}
              />
              {count > 0 && (
                <text x={x + barW / 2} y={y - 5} textAnchor="middle" fill="#172033" fontSize="11" fontWeight="600">
                  {count}
                </text>
              )}
              <text x={x + barW / 2} y={height - 12} textAnchor="middle" fill="#64748B" fontSize="10.5">
                {SHORT_LABELS[item.status] || item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
