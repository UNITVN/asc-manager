import { fetchAnalytics } from "../../api/analytics.js";
import AnalyticsSetupBanner from "./AnalyticsSetupBanner.jsx";
import BreakdownTable from "./BreakdownTable.jsx";
import { UNAVAILABLE_TEXT } from "./MetricTile.jsx";
import useAsync from "./useAsync.js";
import useReportRange from "./useReportRange.js";

const COLUMNS = [
  { key: "impressions", label: "Impressions", format: "count" },
  { key: "pageViews", label: "Page Views", format: "count" },
  { key: "conversionRate", label: "Conversion Rate", format: "percent" },
  { key: "downloads", label: "Downloads", format: "count" },
  { key: "firstTime", label: "First-Time Downloads", format: "count" },
];

/** Custom by Territory: every territory with the five acquisition metrics side by side. */
export default function TerritoryTable({ app, range, filters = {}, onRangeResolved }) {
  const { data, error, loading } = useAsync(
    () => fetchAnalytics("custom-territory", app.id, app.accountId, { range, filters }),
    [app.id, app.accountId, range, filters],
  );
  useReportRange(data?.range, onRangeResolved);

  if (loading && !data) return <p className="text-[13px] text-dark-dim m-0 py-12 text-center">Loading analytics…</p>;
  if (error) return <AnalyticsSetupBanner error={error} />;
  if (data?.state && data.state !== "ready") return <AnalyticsSetupBanner state={data.state} />;

  const reason = Object.values(data?.unavailable ?? {})[0];
  if (!data?.rows?.length && reason) {
    return <p className="text-[13px] text-dark-dim m-0 py-8 text-center">{UNAVAILABLE_TEXT[reason] ?? UNAVAILABLE_TEXT.error}</p>;
  }
  return (
    <BreakdownTable
      title="Territory"
      rows={data?.rows}
      columns={COLUMNS}
      territory
      sortKey="downloads"
      emptyText="No data for this period."
    />
  );
}
