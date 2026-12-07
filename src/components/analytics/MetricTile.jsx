import { formatMetric, formatPercentChange, percentChange } from "../../lib/analyticsMetrics.js";

export const UNAVAILABLE_TEXT = {
  analytics_pending: "Apple is preparing reports (usually 1–2 days).",
  analytics_not_requested: "App Analytics is not enabled.",
  vendor_not_configured: "Vendor number not configured.",
  no_data: "No data for this period.",
  error: "Couldn't load this metric.",
  filter_unsupported: "Not available for this filter.",
  not_in_report: "Not in Apple's report.",
};

function deltaClass(change, invertDelta) {
  if (change == null || change === 0) return "text-dark-dim";
  const good = invertDelta ? change < 0 : change > 0;
  return good ? "text-success" : "text-danger";
}

function Sparkline({ points }) {
  if (!points?.length || points.length < 2) return null;
  const max = Math.max(...points.map((p) => p.value), 0) || 1;
  const coords = points
    .map((p, i) => `${(i / (points.length - 1)) * 100},${28 - (p.value / max) * 26}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="w-full h-6 mt-2" aria-hidden="true">
      <polyline fill="none" stroke="#007aff" strokeWidth="1.5" points={coords} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function MetricTile({
  label,
  value,
  previous,
  format,
  sparkline,
  selected = false,
  onSelect,
  unavailableReason,
  invertDelta = false,
  description,
}) {
  const change = percentChange(value, previous);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      title={description}
      className={`text-left w-full rounded-xl border px-4 py-3.5 font-sans cursor-pointer transition-colors ${
        selected
          ? "bg-dark-hover border-accent"
          : "bg-dark-surface border-dark-border hover:bg-dark-hover/60"
      }`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-dark-dim m-0">{label}</p>
      {unavailableReason ? (
        <p className="text-[12px] text-dark-phantom m-0 mt-2 leading-snug">
          {UNAVAILABLE_TEXT[unavailableReason] ?? UNAVAILABLE_TEXT.error}
        </p>
      ) : (
        <>
          <p className="text-[24px] font-bold text-dark-text m-0 mt-1 leading-tight">{formatMetric(value, format)}</p>
          <p className={`text-[11px] font-semibold m-0 mt-0.5 ${deltaClass(change, invertDelta)}`}>
            {formatPercentChange(change)}
          </p>
          <Sparkline points={sparkline} />
        </>
      )}
    </button>
  );
}
