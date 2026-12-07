import { useState } from "react";
import MetricTileGrid from "./MetricTileGrid.jsx";
import TrendChart from "./TrendChart.jsx";
import { toSeries } from "../../lib/analyticsMetrics.js";

/** Tiles + chart of the selected tile. `tiles` (overview shape) or totals/previousTotals/daily. */
export default function SectionBody({ metrics, totals, previousTotals, daily, tiles, unavailable, chartNote, children }) {
  const [selected, setSelected] = useState(metrics[0].key);
  const metric = metrics.find((m) => m.key === selected) ?? metrics[0];
  const series = tiles ? tiles[metric.key]?.daily ?? [] : toSeries(daily, metric.key);
  const hasSeries =
    !unavailable?.[metric.key] && (tiles ? series.length > 0 : daily?.length > 0 && metric.key in (daily[0] ?? {}));

  return (
    <div className="space-y-4">
      <MetricTileGrid
        metrics={metrics}
        totals={totals}
        previousTotals={previousTotals}
        daily={daily}
        tiles={tiles}
        unavailable={unavailable}
        selectedKey={metric.key}
        onSelect={setSelected}
      />
      <div className="bg-dark-surface rounded-xl border border-dark-border px-4 py-4">
        <p className="text-[13px] font-semibold text-dark-text m-0 mb-1">{metric.label}</p>
        {metric.description && <p className="text-[11px] text-dark-phantom m-0 mb-2">{metric.description}</p>}
        {hasSeries ? (
          <TrendChart series={series} format={metric.format} label={metric.label} />
        ) : (
          <p className="text-[12px] text-dark-dim m-0 py-6 text-center">
            {chartNote ?? "No daily trend for this metric."}
          </p>
        )}
        {children?.(metric)}
      </div>
    </div>
  );
}
