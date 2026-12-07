import { formatMetric } from "../../lib/analyticsMetrics.js";

/** Percent with up to 3 significant digits and no trailing zeros: 0.069 → "6.9%", 0.01 → "1%". */
export function formatCohortPercent(v) {
  return `${Number((v * 100).toPrecision(3))}%`;
}

function formatShort(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

const SHADE = "10, 132, 255";

/**
 * Cohort heatmap: sticky Date and Devices columns, day columns 1…maxDay, an Average row first.
 * null and 0 cells are empty; other cells are shaded by value relative to the table's max.
 */
export default function CohortTable({ title, subtitle, info, cohorts, average, maxDay, format = "percent" }) {
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);
  const all = [...(average?.values ?? []), ...cohorts.flatMap((c) => c.values)].filter((v) => v > 0);
  const max = all.length ? Math.max(...all) : 1;
  const text = (v) => (v == null || v === 0 ? "" : format === "percent" ? formatCohortPercent(v) : formatMetric(v, format));
  const shade = (v) => (v == null || v === 0 ? undefined : `rgba(${SHADE}, ${(0.08 + (0.5 * v) / max).toFixed(3)})`);

  const sticky = "sticky z-10 bg-dark-bg";
  const row = (key, label, devices, values, strong) => (
    <tr key={key}>
      <td className={`${sticky} left-0 min-w-[96px] pr-3 py-1.5 text-[13px] ${strong ? "text-dark-text font-medium" : "text-dark-dim"}`}>{label}</td>
      <td className={`${sticky} left-[96px] min-w-[64px] pr-4 py-1.5 text-right text-[13px] text-dark-dim tabular-nums`}>{devices}</td>
      {values.map((v, i) => (
        <td
          key={days[i]}
          className="min-w-[88px] h-[44px] text-center text-[13px] text-dark-text tabular-nums border border-dark-border/60"
          style={{ backgroundColor: shade(v) }}
        >
          {text(v)}
        </td>
      ))}
    </tr>
  );

  return (
    <div>
      <div className="mb-2">
        <h3 className="text-[13px] font-semibold text-dark-text m-0 tracking-wide inline-flex items-center gap-1.5">
          {title.toUpperCase()}
          {info && (
            <span title={info} aria-label={info} className="inline-flex w-4 h-4 items-center justify-center rounded-full border border-dark-border text-[10px] text-dark-dim cursor-help">
              i
            </span>
          )}
        </h3>
        {subtitle && <p className="text-[12px] text-dark-dim m-0">{subtitle}</p>}
      </div>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-[3px]">
          <thead>
            <tr>
              <th className={`${sticky} left-0 text-left text-[12px] font-normal text-dark-dim pr-3 py-1`}>Date</th>
              <th className={`${sticky} left-[96px] text-right text-[12px] font-normal text-dark-dim pr-4 py-1`}>Devices</th>
              {days.map((d) => (
                <th key={d} className="text-center text-[12px] font-normal text-dark-dim py-1">{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {average && row("average", "Average", average.devices, average.values, true)}
            {average && (
              <tr aria-hidden="true">
                <td colSpan={days.length + 2} className="h-3 p-0" />
              </tr>
            )}
            {cohorts.map((c) => row(c.date, formatShort(c.date), c.devices, c.values))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
