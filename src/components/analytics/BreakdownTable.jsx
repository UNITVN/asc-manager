import { useState } from "react";
import { formatMetric } from "../../lib/analyticsMetrics.js";
import { TERRITORY_MAP, territoryNameFromAlpha2 } from "../../lib/territories.js";

function territoryName(key) {
  const code = String(key || "").toUpperCase();
  if (code.length === 3 && TERRITORY_MAP.has(code)) return TERRITORY_MAP.get(code).name;
  if (code.length === 2) return territoryNameFromAlpha2(code);
  return key;
}

/**
 * Rows sorted by `sortKey` (default: the first column, desc); `territory` maps 2/3-letter codes to
 * names. With no rows it renders nothing, or a card saying `emptyText` when given.
 */
export default function BreakdownTable({ title, rows, columns, limit = 10, territory = false, sortKey: sortBy, emptyText }) {
  const [showAll, setShowAll] = useState(false);
  if (!rows?.length) {
    if (!emptyText) return null;
    return (
      <div className="bg-dark-surface rounded-xl border border-dark-border px-4 py-3.5">
        <p className="text-[13px] font-semibold text-dark-text m-0 pb-2">{title}</p>
        <p className="text-[13px] text-dark-dim m-0">{emptyText}</p>
      </div>
    );
  }

  const sortKey = sortBy ?? columns[0].key;
  const sorted = [...rows].sort((a, b) => (b[sortKey] ?? 0) - (a[sortKey] ?? 0));
  const visible = showAll ? sorted : sorted.slice(0, limit);

  return (
    <div className="bg-dark-surface rounded-xl border border-dark-border overflow-hidden">
      <p className="text-[13px] font-semibold text-dark-text m-0 px-4 pt-3.5 pb-2">{title}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-dark-border">
              <th className="text-left font-semibold text-dark-dim text-[11px] uppercase tracking-wide px-4 py-2">Name</th>
              {columns.map((c) => (
                <th key={c.key} className="text-right font-semibold text-dark-dim text-[11px] uppercase tracking-wide px-4 py-2">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.key} className="border-b border-dark-border last:border-b-0">
                <td className="px-4 py-2.5 text-dark-text">{territory ? territoryName(row.key) : row.key}</td>
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-2.5 text-right text-dark-text">
                    {c.format === "text" ? row[c.key] || "—" : formatMetric(row[c.key], c.format)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > limit && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="w-full py-2.5 text-[12px] font-semibold text-accent bg-transparent border-none border-t border-dark-border cursor-pointer font-sans"
        >
          {showAll ? "Show less" : "Show all"}
        </button>
      )}
    </div>
  );
}
