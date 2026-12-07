import { useState } from "react";
import { enableAnalytics, fetchAnalytics } from "../../api/analytics.js";
import AnalyticsSetupBanner from "./AnalyticsSetupBanner.jsx";
import CohortTable from "./CohortTable.jsx";
import DateNavigator from "./DateNavigator.jsx";
import { UNAVAILABLE_TEXT } from "./MetricTile.jsx";
import useAsync from "./useAsync.js";

const LOOKBACK_DAYS = 90;

function shift(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Shared shell for Retention and Cohorts: date navigator, setup banner, cohort table. */
export default function CohortSection({ path, app, filters = {}, canEdit, params = {}, table, controls }) {
  const [end, setEnd] = useState(undefined);
  const { data, error, loading, reload } = useAsync(
    () => fetchAnalytics(path, app.id, app.accountId, { end, filters, ...params }),
    [path, app.id, app.accountId, end, filters, ...Object.values(params)],
  );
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

  if (loading && !data) return <p className="text-[13px] text-dark-dim m-0 py-12 text-center">Loading analytics…</p>;
  if (error || enableError) return <AnalyticsSetupBanner error={enableError ?? error} />;
  if (data?.state && data.state !== "ready") {
    return <AnalyticsSetupBanner state={data.state} canEnable={canEdit} onEnable={handleEnable} enabling={enabling} />;
  }

  const reason = Object.values(data?.unavailable ?? {})[0];
  const shown = end ?? data?.end;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>{controls}</div>
        <DateNavigator
          value={shown}
          latest={data?.latestDate}
          earliest={data?.latestDate ? shift(data.latestDate, -LOOKBACK_DAYS) : undefined}
          onChange={setEnd}
        />
      </div>
      {reason ? (
        <p className="text-[13px] text-dark-dim m-0 py-8 text-center">{UNAVAILABLE_TEXT[reason] ?? UNAVAILABLE_TEXT.error}</p>
      ) : (
        <CohortTable {...table} cohorts={data?.cohorts ?? []} average={data?.average} maxDay={data?.maxDay ?? 30} />
      )}
    </div>
  );
}
