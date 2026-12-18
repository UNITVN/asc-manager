import { useEffect, useState } from "react";

const PRESETS = [7, 30, 90];
const MAX_DAYS = 90;

function spanDays(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
}

/**
 * value: { days } or { from, to }. `resolved` ({ from, to }) is the range the server answered with:
 * a preset only becomes dates there (it ends at the newest date with data), so the inputs show it.
 */
export default function RangePicker({ value, resolved, onChange }) {
  const shownFrom = value?.from ?? resolved?.from ?? "";
  const shownTo = value?.to ?? resolved?.to ?? "";
  const [from, setFrom] = useState(shownFrom);
  const [to, setTo] = useState(shownTo);
  const [error, setError] = useState(null);

  // The inputs are a draft: follow the applied range whenever it changes.
  useEffect(() => {
    setFrom(shownFrom);
    setTo(shownTo);
  }, [shownFrom, shownTo]);

  function apply() {
    if (!from || !to || from > to) {
      setError("Choose a start date on or before the end date");
      return;
    }
    if (spanDays(from, to) > MAX_DAYS) {
      setError(`Range is limited to ${MAX_DAYS} days`);
      return;
    }
    setError(null);
    onChange({ from, to });
  }

  const inputClass =
    "px-2 py-1.5 bg-dark-card border border-dark-border-light rounded-md text-dark-text text-[11px] font-sans outline-none";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1 bg-dark-surface border border-dark-border rounded-lg p-1">
          {PRESETS.map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                setError(null);
                onChange({ days });
              }}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border-none cursor-pointer font-sans ${
                value?.days === days ? "bg-dark-hover text-dark-text" : "bg-transparent text-dark-dim hover:text-dark-text"
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1 text-[11px] text-dark-dim">
          From
          <input type="date" aria-label="From" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </label>
        <label className="flex items-center gap-1 text-[11px] text-dark-dim">
          To
          <input type="date" aria-label="To" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </label>
        <button
          type="button"
          onClick={apply}
          className="px-3 py-1.5 rounded-md text-[11px] font-semibold bg-accent text-white border-none cursor-pointer font-sans"
        >
          Apply
        </button>
      </div>
      {error && <p className="text-[11px] text-danger m-0">{error}</p>}
    </div>
  );
}
