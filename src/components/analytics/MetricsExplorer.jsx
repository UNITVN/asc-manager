import { useState } from "react";
import useReportRange from "./useReportRange.js";
import { fetchAnalytics } from "../../api/analytics.js";
import { formatMetric } from "../../lib/analyticsMetrics.js";
import { FILTER_DIM_LABELS } from "../../lib/analyticsNav.js";
import AnalyticsSetupBanner from "./AnalyticsSetupBanner.jsx";
import { UNAVAILABLE_TEXT } from "./MetricTile.jsx";
import TerritoryTable from "./TerritoryTable.jsx";
import TrendChart from "./TrendChart.jsx";
import useAsync from "./useAsync.js";

const APP_STORE = ["pageType", "sourceType", "device", "platformVersion", "territory"];
const USAGE = ["appVersion", "device", "platformVersion", "sourceType", "territory"];

/** Explorer metrics: server key, label, format and the dims its reports carry (for View by). */
const GROUPS = [
  {
    label: "App Store",
    metrics: [
      ["impressions", "Impressions", "count", APP_STORE],
      ["pageViews", "Product Page Views", "count", APP_STORE],
      ["conversionRate", "Conversion Rate", "percent", APP_STORE],
      ["totalDownloads", "Total Downloads", "count", APP_STORE],
      ["firstTime", "First-Time Downloads", "count", APP_STORE],
      ["redownloads", "Redownloads", "count", APP_STORE],
      ["updates", "Updates", "count", APP_STORE],
    ],
  },
  {
    label: "Sales",
    metrics: [
      ["proceedsUsd", "Proceeds", "usd", ["device", "sourceType", "territory"]],
      ["purchases", "In-App Purchases", "count", ["device", "sourceType", "territory"]],
      ["payingUsers", "Paying Users", "count", ["device", "sourceType", "territory"]],
    ],
  },
  {
    label: "Usage",
    metrics: [
      ["sessions", "Sessions", "count", USAGE],
      ["activeDevices", "Active Devices", "count", USAGE],
      ["installs", "Installations", "count", USAGE],
      ["deletions", "Deletions", "count", USAGE],
      ["crashes", "Crashes", "count", ["appVersion", "device", "platformVersion"]],
    ],
  },
];

const METRICS = Object.fromEntries(
  GROUPS.flatMap((g) => g.metrics).map(([key, label, format, dims]) => [key, { key, label, format, dims }]),
);
// Each metric's dims mirror the server's FACT_KINDS (intersection over the metric's kinds).
const VIEW_BY = ["territory", "device", "sourceType", "pageType", "appVersion", "platformVersion"];

/** A table view, not a server metric: kept out of GROUPS, which mirror the server's metric keys. */
const CUSTOM_TERRITORY = "customTerritory";

const selectClass =
  "px-3 py-1.5 rounded-lg text-[13px] bg-dark-surface text-dark-text border border-dark-border font-sans cursor-pointer";

/** Metrics: one metric over the range, optionally split into its top values of a dimension. */
export default function MetricsExplorer({ app, range, filters = {}, onRangeResolved }) {
  const [metricKey, setMetricKey] = useState("totalDownloads");
  const [groupBy, setGroupBy] = useState("none");
  const metric = METRICS[metricKey];
  const custom = metricKey === CUSTOM_TERRITORY;

  const { data, error, loading } = useAsync(
    () =>
      custom
        ? Promise.resolve(null)
        : fetchAnalytics("metric", app.id, app.accountId, {
            range,
            filters,
            metric: metricKey,
            groupBy: groupBy === "none" ? undefined : groupBy,
          }),
    [app.id, app.accountId, range, filters, metricKey, groupBy],
  );
  useReportRange(data?.range, onRangeResolved);

  function changeMetric(key) {
    setMetricKey(key);
    if (groupBy !== "none" && !METRICS[key]?.dims.includes(groupBy)) setGroupBy("none");
  }

  const series = data?.series ?? [];
  const reason = Object.values(data?.unavailable ?? {})[0];
  const toPoints = (s) => s.daily.map((d) => ({ date: d.date, value: d.value }));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <label className="inline-flex items-center gap-2 text-[12px] text-dark-dim">
          Metric
          <select aria-label="Metric" className={selectClass} value={metricKey} onChange={(e) => changeMetric(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.metrics.map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </optgroup>
            ))}
            <optgroup label="Custom">
              <option value={CUSTOM_TERRITORY}>Custom by Territory</option>
            </optgroup>
          </select>
        </label>
        {!custom && (
          <label className="inline-flex items-center gap-2 text-[12px] text-dark-dim">
            View by
            <select aria-label="View by" className={selectClass} value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
              <option value="none">None</option>
              {VIEW_BY.map((dim) => (
                <option key={dim} value={dim} disabled={!metric.dims.includes(dim)}>
                  {FILTER_DIM_LABELS[dim]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {custom ? (
        <TerritoryTable app={app} range={range} filters={filters} onRangeResolved={onRangeResolved} />
      ) : loading && !data ? (
        <p className="text-[13px] text-dark-dim m-0 py-12 text-center">Loading analytics…</p>
      ) : error ? (
        <AnalyticsSetupBanner error={error} />
      ) : data?.state && data.state !== "ready" ? (
        <AnalyticsSetupBanner state={data.state} />
      ) : reason ? (
        <p className="text-[13px] text-dark-dim m-0 py-8 text-center">{UNAVAILABLE_TEXT[reason] ?? UNAVAILABLE_TEXT.error}</p>
      ) : series.length === 0 ? (
        <p className="text-[13px] text-dark-dim m-0 py-8 text-center">No data for this period.</p>
      ) : (
        <>
          <div className="bg-dark-surface rounded-xl border border-dark-border px-4 py-3">
            <TrendChart
              series={toPoints(series[0])}
              seriesLabel={series[0].label}
              label={metric.label}
              format={metric.format}
              extraSeries={series.slice(1).map((s) => ({ label: s.label, points: toPoints(s) }))}
            />
          </div>
          <table className="w-full border-collapse text-[13px] bg-dark-surface rounded-xl border border-dark-border overflow-hidden">
            <thead>
              <tr className="border-b border-dark-border">
                <th className="text-left font-semibold text-dark-dim text-[11px] uppercase tracking-wide px-4 py-2">
                  {groupBy === "none" ? "Metric" : FILTER_DIM_LABELS[groupBy]}
                </th>
                <th className="text-right font-semibold text-dark-dim text-[11px] uppercase tracking-wide px-4 py-2">{metric.label}</th>
              </tr>
            </thead>
            <tbody>
              {series.map((s) => (
                <tr key={s.label} className="border-b border-dark-border last:border-b-0">
                  <td className="px-4 py-2.5 text-dark-text">{s.label}</td>
                  <td className="px-4 py-2.5 text-right text-dark-text">{formatMetric(s.total, metric.format)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
