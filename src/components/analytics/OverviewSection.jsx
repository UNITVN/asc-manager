import { useState } from "react";
import useReportRange from "./useReportRange.js";
import { enableAnalytics, fetchAnalyticsSection, fetchAnalyticsStatus } from "../../api/analytics.js";
import { SECTION_METRICS } from "../../lib/analyticsMetrics.js";
import AnalyticsSetupBanner from "./AnalyticsSetupBanner.jsx";
import SectionBody from "./SectionBody.jsx";
import useAsync from "./useAsync.js";

/** Section that owns each overview tile, for "View in …" links. */
const OWNER = {
  impressions: "sources",
  pageViews: "sources",
  conversionRate: "sources",
  totalDownloads: "sources",
  proceedsUsd: "sales",
  sessions: "metrics",
  crashes: "metrics",
  activePlans: "subscriptions",
};
const SECTION_TITLE = { sources: "Sources", sales: "Sales", metrics: "Metrics", subscriptions: "Subscriptions" };

export default function OverviewSection({ app, range, filters = {}, onRangeResolved, canEdit, onNavigate }) {
  const overview = useAsync(
    () => fetchAnalyticsSection("overview", app.id, app.accountId, range, filters),
    [app.id, app.accountId, range, filters],
  );
  useReportRange(overview.data?.range, onRangeResolved);
  const status = useAsync(() => fetchAnalyticsStatus(app.id, app.accountId), [app.id, app.accountId]);
  const [enabling, setEnabling] = useState(false);
  const [enableError, setEnableError] = useState(null);

  async function handleEnable() {
    setEnabling(true);
    try {
      await enableAnalytics(app.id, app.accountId);
      status.reload();
      overview.reload();
    } catch (err) {
      setEnableError(err);
    } finally {
      setEnabling(false);
    }
  }

  if (overview.loading) return <p className="text-[13px] text-dark-dim m-0 py-12 text-center">Loading analytics…</p>;
  if (overview.error) return <p className="text-[13px] text-danger m-0">{overview.error.message}</p>;

  return (
    <div className="space-y-4">
      <AnalyticsSetupBanner
        state={status.data?.state}
        error={enableError ?? status.error}
        canEnable={canEdit}
        onEnable={handleEnable}
        enabling={enabling}
      />
      <SectionBody metrics={SECTION_METRICS.overview} tiles={overview.data?.tiles ?? {}}>
        {(metric) =>
          onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(OWNER[metric.key])}
              className="mt-2 text-[12px] font-semibold text-accent bg-transparent border-none cursor-pointer font-sans px-0"
            >
              View in {SECTION_TITLE[OWNER[metric.key]]} ›
            </button>
          )
        }
      </SectionBody>
    </div>
  );
}
