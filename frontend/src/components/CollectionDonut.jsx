import { formatINR } from "../utils/formatters";

export default function CollectionDonut({ totalValue, collected, outstanding }) {
  const total = Math.max(Number(totalValue || 0), 0);
  const col = Math.max(Number(collected || 0), 0);
  const out = Math.max(Number(outstanding || 0), 0);
  const pct = total > 0 ? Math.min(100, Math.round((col / total) * 100)) : 0;

  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="donut-wrap">
      <div className="donut-svg-box">
        <svg width="164" height="164" viewBox="0 0 164 164" aria-label={`Collected ${pct}% of confirmed admission value`}>
          <defs>
            <linearGradient id="ef-donut-collected" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <circle cx="82" cy="82" r={radius} fill="none" stroke="#E8F0FA" strokeWidth="16" />
          <circle
            cx="82"
            cy="82"
            r={radius}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="16"
            strokeDasharray={circumference}
            strokeDashoffset={total > 0 ? 0 : circumference}
            transform="rotate(-90 82 82)"
            opacity="0.22"
          />
          <circle
            cx="82"
            cy="82"
            r={radius}
            fill="none"
            stroke="url(#ef-donut-collected)"
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 82 82)"
            style={{ transition: "stroke-dashoffset 0.35s ease", filter: "drop-shadow(0 3px 6px rgba(30, 64, 175, 0.22))" }}
          />
        </svg>
        <div className="donut-center">
          <strong className="tabular">{pct}%</strong>
          <span>Collected</span>
        </div>
      </div>

      <div className="donut-legend">
        <div className="donut-legend-tile donut-legend-tile--blue">
          <span className="donut-dot" style={{ background: "#2563EB" }} />
          <div>
            <div className="donut-legend-label">Collected Payments</div>
            <strong className="tabular" style={{ color: "var(--blue-deep)", fontSize: 15 }}>
              {formatINR(col)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-tile donut-legend-tile--amber">
          <span className="donut-dot" style={{ background: "#D97706" }} />
          <div>
            <div className="donut-legend-label">Outstanding Fees</div>
            <strong className="tabular" style={{ color: "var(--amber-dark)", fontSize: 15 }}>
              {formatINR(out)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-tile">
          <span className="donut-dot" style={{ background: "#172554" }} />
          <div>
            <div className="donut-legend-label">Confirmed Admission Value</div>
            <strong className="tabular" style={{ color: "var(--navy)", fontSize: 15 }}>
              {formatINR(total)}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
