import { useEffect } from "react";
import useReportRange from "./useReportRange.js";
import PurchaseMetrics from "../PurchaseMetrics.jsx";
import { UNAVAILABLE_TEXT } from "./MetricTile.jsx";
import { fetchAppPurchaseMetrics, fetchAppSales } from "../../api/index.js";
import { previousRangeOf, SECTION_METRICS } from "../../lib/analyticsMetrics.js";
import BreakdownTable from "./BreakdownTable.jsx";
import SectionBody from "./SectionBody.jsx";
import useAsync from "./useAsync.js";

/** Sales, proceeds (USD estimates) and IAP units for a range: one /sales and one /sales/metrics call. */
async function loadPeriod(app, range, filters) {
  const [sales, purchases] = await Promise.all([
    fetchAppSales(app.id, app.accountId, { ...range, filters }),
    fetchAppPurchaseMetrics(app.id, app.accountId, { ...range, type: "all" }),
  ]);
  const units = new Map((purchases.daily ?? []).map((d) => [d.date, d.units]));
  // /sales/metrics has no filters: under a filter its unit count would be unfiltered, so it is unknown.
  const filtered = Object.values(filters ?? {}).some((v) => v?.length);
  return {
    sales,
    unavailable: filtered ? { inAppPurchases: "filter_unsupported" } : {},
    totals: {
      sales: sales.totals?.salesUsdDisplay ?? 0,
      proceeds: sales.totals?.proceedsUsdDisplay ?? 0,
      inAppPurchases: filtered ? null : purchases.totals?.units ?? 0,
      downloads: sales.totals?.downloads ?? 0,
      redownloads: sales.totals?.redownloads ?? 0,
      updates: sales.totals?.updates ?? 0,
    },
    daily: (sales.daily ?? []).map((d) => ({
      date: d.date,
      sales: d.salesUsdDisplay ?? 0,
      proceeds: d.proceedsUsdDisplay ?? 0,
      inAppPurchases: filtered ? null : units.get(d.date) ?? 0,
      downloads: d.downloads ?? 0,
      redownloads: d.redownloads ?? 0,
      updates: d.updates ?? 0,
    })),
  };
}

const TERRITORY_COLUMNS = [
  { key: "downloads", label: "Downloads", format: "count" },
  { key: "redownloads", label: "Redownloads", format: "count" },
];

export default function SalesSection({ app, range, filters = {}, onRangeResolved, onNotConfigured }) {
  const { data, error, loading } = useAsync(async () => {
    const current = await loadPeriod(app, range, filters);
    const prev = previousRangeOf(current.sales.range);
    const previous = prev && current.sales.totals ? await loadPeriod(app, prev, filters) : null;
    return { current, previous };
  }, [app.id, app.accountId, range, filters]);
  useReportRange(data?.current.sales.range, onRangeResolved);

  const vendorMissing = error?.status === 409 || error?.code === "VENDOR_NUMBER_NOT_CONFIGURED";
  useEffect(() => {
    if (vendorMissing) onNotConfigured?.();
  }, [vendorMissing, onNotConfigured]);

  if (loading) return <p className="text-[13px] text-dark-dim m-0 py-12 text-center">Loading analytics…</p>;
  if (vendorMissing) return null;
  if (error) return <p className="text-[13px] text-danger m-0">{error.message || "Failed to load sales data"}</p>;

  const { current, previous } = data;
  const missing = current.sales.freshness?.missingDates ?? [];
  const purchases = (
    <div className="space-y-3 pt-2">
      <h3 className="text-[17px] font-semibold text-dark-text m-0">Purchases</h3>
      <PurchaseMetrics app={app} onNotConfigured={onNotConfigured} />
    </div>
  );
  if (!current.sales.totals) {
    const reason = Object.values(current.sales.unavailable ?? {})[0];
    return (
      <div className="space-y-4">
        <p className="text-[13px] text-dark-dim m-0 py-8 text-center">{UNAVAILABLE_TEXT[reason] ?? UNAVAILABLE_TEXT.error}</p>
        {purchases}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <SectionBody
        metrics={SECTION_METRICS.sales}
        totals={current.totals}
        previousTotals={previous?.totals}
        daily={current.daily}
        unavailable={current.unavailable}
      />
      <BreakdownTable
        title="Downloads by Territory"
        rows={(current.sales.territories ?? []).map((t) => ({ key: t.code, downloads: t.downloads, redownloads: t.redownloads }))}
        columns={TERRITORY_COLUMNS}
        territory
      />
      <p className="text-[11px] text-dark-phantom m-0">
        Sales &amp; Trends · USD estimates using daily FX rates
        {current.sales.fx?.asOf ? ` (${current.sales.fx.asOf})` : ""}, adjusted to approximate App Store Connect.
        {current.sales.fx?.unknownCurrencies?.length
          ? ` Excluded (unknown FX): ${current.sales.fx.unknownCurrencies.join(", ")}.`
          : ""}
        {missing.length ? ` ${missing.length} day(s) unavailable in this range.` : ""}
      </p>
      {purchases}
    </div>
  );
}
