import { formatINR } from "../utils/formatters";

export default function CollectionDonut({ totalValue, collected, outstanding }) {
  const total = Math.max(Number(totalValue || 0), 0);
  const col = Math.max(Number(collected || 0), 0);
  const out = Math.max(Number(outstanding || 0), 0);
  const pct = total > 0 ? Math.min(100, Math.round((col / total) * 100)) : 0;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="donut-wrap">
      <div className="donut-svg-box">
        <svg width="148" height="148" viewBox="0 0 148 148" aria-label={`Collected ${pct}% of confirmed admission value`}>
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="14"
          />
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="#D97706"
            strokeWidth="14"
            strokeDasharray={circumference}
            strokeDashoffset={total > 0 ? 0 : circumference}
            transform="rotate(-90 74 74)"
            opacity="0.28"
          />
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="#16A34A"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 74 74)"
            style={{ transition: "stroke-dashoffset 0.35s ease" }}
          />
        </svg>
        <div className="donut-center">
          <strong className="tabular">{pct}%</strong>
          <span>Collected</span>
        </div>
      </div>

      <div className="donut-legend">
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#16A34A" }} />
          <div>
            <div className="donut-legend-label">Collected Payments</div>
            <strong className="tabular" style={{ color: "var(--green-dark)" }}>
              {formatINR(col)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#D97706" }} />
          <div>
            <div className="donut-legend-label">Outstanding Fees</div>
            <strong className="tabular" style={{ color: "var(--amber-dark)" }}>
              {formatINR(out)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#2563EB" }} />
          <div>
            <div className="donut-legend-label">Confirmed Admission Value</div>
            <strong className="tabular" style={{ color: "var(--navy)" }}>
              {formatINR(total)}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
