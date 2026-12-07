import { useState } from "react";
import { buildChartGeometry, niceScale } from "../../lib/chartGeometry.js";
import { formatMetric } from "../../lib/analyticsMetrics.js";
import { formatShortDate } from "../../lib/salesMetrics.js";

/** Line chart of `series`; `comparisonSeries` (previous period, same length) is drawn dashed. */
export default function TrendChart({ series, format, label, comparisonSeries }) {
  const [hovered, setHovered] = useState(null);

  if (!series?.length) {
    return <p className="text-[13px] text-dark-dim m-0 py-8 text-center">No data for this period.</p>;
  }

  // One y-scale for both lines: the larger of the two series.
  const maxValue = Math.max(...[...series, ...(comparisonSeries ?? [])].map((p) => Number(p.value) || 0), 0);
  const top = niceScale(maxValue || 1);
  const axis = (v) => (format === "percent" ? `${(v * 100).toFixed(1)}%` : formatMetric(v, format));
  const geometry = buildChartGeometry(series, { formatAxis: axis, niceMax: () => top });
  const comparison = comparisonSeries?.length
    ? buildChartGeometry(
        comparisonSeries.slice(0, series.length).map((p, i) => ({ date: series[i].date, value: p.value })),
        { formatAxis: axis, niceMax: () => top },
      )
    : null;

  return (
    <div className="relative px-1 py-2">
      <svg viewBox={`0 0 ${geometry.width} ${geometry.height}`} className="w-full h-auto" role="img" aria-label={`${label} trend`}>
        {geometry.yTicks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={geometry.pad.left}
              x2={geometry.width - geometry.pad.right}
              y1={tick.y}
              y2={tick.y}
              stroke="currentColor"
              className="text-dark-border"
              strokeDasharray="4 4"
            />
            <text x={geometry.pad.left - 8} y={tick.y + 4} textAnchor="end" className="fill-dark-phantom text-[10px]">
              {axis(tick.value)}
            </text>
          </g>
        ))}
        {comparison && (
          <polyline fill="none" stroke="#8e8e93" strokeWidth="1.5" strokeDasharray="5 4" points={comparison.line} />
        )}
        <polyline fill="none" stroke="#007aff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={geometry.line} />
        {geometry.points.map((point) => (
          <g key={point.date}>
            <circle
              cx={point.x}
              cy={point.y}
              r="12"
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHovered(point)}
              onMouseLeave={() => setHovered(null)}
            />
            <circle cx={point.x} cy={point.y} r={hovered?.date === point.date ? 4 : 2.5} fill="#007aff" pointerEvents="none" />
          </g>
        ))}
        {geometry.xLabels.map((l) => (
          <text key={l.label} x={l.x} y={geometry.height - 8} textAnchor="middle" className="fill-dark-dim text-[10px]">
            {l.label}
          </text>
        ))}
      </svg>
      {hovered && (
        <div
          className="absolute z-10 pointer-events-none -translate-x-1/2 -translate-y-full"
          style={{
            left: `${(hovered.x / geometry.width) * 100}%`,
            top: `${(hovered.y / geometry.height) * 100}%`,
            marginTop: "-8px",
          }}
        >
          <div className="bg-dark-card border border-dark-border-light rounded-lg px-2.5 py-1.5 shadow-lg text-center whitespace-nowrap">
            <p className="text-[10px] text-dark-dim m-0">{formatShortDate(hovered.date)}</p>
            <p className="text-[12px] font-semibold text-dark-text m-0 mt-0.5">{formatMetric(hovered.value, format)}</p>
          </div>
        </div>
      )}
    </div>
  );
}
