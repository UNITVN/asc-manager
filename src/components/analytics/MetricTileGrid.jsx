import MetricTile from "./MetricTile.jsx";
import { toSeries } from "../../lib/analyticsMetrics.js";

/** Tiles for one section. `tiles` (overview) overrides totals/previousTotals/daily per key. */
/** `unavailable` maps a metric key to a reason (e.g. its report is still being prepared). */
export default function MetricTileGrid({ metrics, totals, previousTotals, daily, tiles, unavailable, selectedKey, onSelect }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {metrics.map((metric) => {
        const tile = tiles?.[metric.key];
        return (
          <MetricTile
            key={metric.key}
            label={metric.label}
            description={metric.description}
            format={metric.format}
            invertDelta={metric.invertDelta}
            value={tile ? tile.value : totals?.[metric.key]}
            previous={tile ? tile.previous : previousTotals?.[metric.key]}
            sparkline={tile ? tile.daily : toSeries(daily, metric.key)}
            unavailableReason={tile?.unavailableReason ?? unavailable?.[metric.key]}
            selected={selectedKey === metric.key}
            onSelect={() => onSelect?.(metric.key)}
          />
        );
      })}
    </div>
  );
}
