import { useEffect, useState } from "react";
import useReportRange from "./useReportRange.js";
import { enableAnalytics, fetchAnalyticsSection } from "../../api/analytics.js";
import { SECTION_METRICS } from "../../lib/analyticsMetrics.js";
import AnalyticsSetupBanner from "./AnalyticsSetupBanner.jsx";
import BreakdownTable from "./BreakdownTable.jsx";
import SectionBody from "./SectionBody.jsx";
import { UNAVAILABLE_TEXT } from "./MetricTile.jsx";
import useAsync from "./useAsync.js";

function Loading() {
  return <p className="text-[13px] text-dark-dim m-0 py-12 text-center">Loading analytics…</p>;
}

/**
 * A server-computed section (acquisition, usage, subscriptions). `tables`: [{ title, rows(data), columns, territory? }].
 */
export default function ReportSection({ section, app, range, filters = {}, onRangeResolved, canEdit, onNotConfigured, tables = [], chartNote, footer }) {
  const { data, error, loading, reload } = useAsync(
    () => fetchAnalyticsSection(section, app.id, app.accountId, range, filters),
    [section, app.id, app.accountId, range, filters],
  );
  useReportRange(data?.range, onRangeResolved);
  const [enabling, setEnabling] = useState(false);
  const [enableError, setEnableError] = useState(null);

  async function handleEnable() {
    setEnabling(true);
    setEnableError(null);
    try {
      await enableAnalytics(app.id, app.accountId);
      reload();
    } catch (err) {
      setEnableError(err);
    } finally {
      setEnabling(false);
    }
  }

  const vendorMissing = error?.status === 409 || error?.code === "VENDOR_NUMBER_NOT_CONFIGURED";
  useEffect(() => {
    if (vendorMissing) onNotConfigured?.();
  }, [vendorMissing, onNotConfigured]);

  if (loading) return <Loading />;
  if (vendorMissing) return null;
  if (error || enableError) return <AnalyticsSetupBanner error={enableError ?? error} />;
  if (data?.state && data.state !== "ready") {
    return <AnalyticsSetupBanner state={data.state} canEnable={canEdit} onEnable={handleEnable} enabling={enabling} />;
  }
  if (!data?.totals) {
    const reason = Object.values(data?.unavailable ?? {})[0];
    return (
      <p className="text-[13px] text-dark-dim m-0 py-8 text-center">
        {reason ? UNAVAILABLE_TEXT[reason] ?? UNAVAILABLE_TEXT.error : "No data for this period."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <SectionBody
        metrics={SECTION_METRICS[section]}
        totals={data.totals}
        previousTotals={data.previousTotals}
        daily={data.daily}
        unavailable={data.unavailable}
        chartNote={typeof chartNote === "function" ? chartNote(data) : chartNote}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {tables.map((t) => (
          <BreakdownTable
            key={t.title}
            title={t.title}
            rows={t.rows(data)}
            columns={t.columns}
            territory={t.territory}
            sortKey={t.sortKey}
            emptyText={t.emptyText}
          />
        ))}
      </div>
      {footer?.(data)}
      {data.missingDates?.length > 0 && (
        <p className="text-[11px] text-dark-phantom m-0">{data.missingDates.length} day(s) unavailable in this range.</p>
      )}
    </div>
  );
}
