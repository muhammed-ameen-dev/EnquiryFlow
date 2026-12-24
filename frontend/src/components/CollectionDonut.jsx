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
            stroke="#ebd0a7"
            strokeWidth="14"
          />
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="#246b52"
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
          <span className="donut-dot" style={{ background: "#246b52" }} />
          <div>
            <div className="donut-legend-label">Collected Payments</div>
            <strong className="tabular" style={{ color: "var(--forest)" }}>
              {formatINR(col)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#d79a52" }} />
          <div>
            <div className="donut-legend-label">Outstanding Fees</div>
            <strong className="tabular" style={{ color: "var(--status-amber)" }}>
              {formatINR(out)}
            </strong>
          </div>
        </div>
        <div className="donut-legend-row">
          <span className="donut-dot" style={{ background: "#a8b9a7" }} />
          <div>
            <div className="donut-legend-label">Confirmed Admission Value</div>
            <strong className="tabular">{formatINR(total)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
