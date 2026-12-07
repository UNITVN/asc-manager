import { useRef } from "react";

function shift(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatLong(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

/** "‹ November 29 ›" pill: arrows move one day within [earliest, latest]; the label opens a date picker. */
export default function DateNavigator({ value, latest, earliest, onChange }) {
  const input = useRef(null);
  if (!value) return null;
  const arrow = "w-8 h-8 inline-flex items-center justify-center rounded-full bg-transparent border-none text-white text-[18px] cursor-pointer font-sans disabled:opacity-40 disabled:cursor-default";
  return (
    <div className="inline-flex items-center rounded-full bg-accent px-1 py-0.5">
      <button type="button" aria-label="Previous day" className={arrow} disabled={earliest && value <= earliest} onClick={() => onChange(shift(value, -1))}>
        ‹
      </button>
      <button
        type="button"
        className="px-4 bg-transparent border-none text-white text-[14px] font-semibold cursor-pointer font-sans"
        onClick={() => input.current?.showPicker?.() ?? input.current?.click()}
      >
        {formatLong(value)}
      </button>
      <input
        ref={input}
        type="date"
        aria-label="Choose date"
        className="sr-only"
        value={value}
        min={earliest}
        max={latest}
        onChange={(e) => e.target.value && onChange(e.target.value)}
      />
      <button type="button" aria-label="Next day" className={arrow} disabled={latest && value >= latest} onClick={() => onChange(shift(value, 1))}>
        ›
      </button>
    </div>
  );
}
