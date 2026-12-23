import { formatINR } from "../utils/formatters";

export default function CollectionDonut({ totalValue, collected, outstanding }) {
  const total = Math.max(Number(totalValue || 0), 0);
  const col = Math.max(Number(collected || 0), 0);
  const out = Math.max(Number(outstanding || 0), 0);
  const pct = total > 0 ? Math.min(100, Math.round((col / total) * 100)) : 0;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="donut-wrap">
      <div className="donut-svg-box">
        <svg width="144" height="144" viewBox="0 0 144 144" aria-label={`Collected ${pct}%`}>
          <circle
            cx="72"
            cy="72"
            r={radius}
            fill="none"
            stroke="#fde68a"
            strokeWidth="16"
          />
          <circle
            cx="72"
            cy="72"
            r={radius}
            fill="none"
            stroke="#059669"
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 72 72)"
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
          <span className="donut-dot" style={{ background: "#059669" }} />
          <div>
            <div className="donut-legend-label">Collected Payments</div>
            <strong className="tabular" style={{ color: "var(--success)" }}>
              {formatINR(col)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#d97706" }} />
          <div>
            <div className="donut-legend-label">Outstanding Fees</div>
            <strong className="tabular" style={{ color: "#b45309" }}>
              {formatINR(out)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#64748b" }} />
          <div>
            <div className="donut-legend-label">Confirmed Admission Value</div>
            <strong className="tabular">{formatINR(total)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
