import { useEffect, useRef, useState } from "react";
import { FILTER_DIM_LABELS } from "../../lib/analyticsNav.js";

/**
 * "Add Filter" pill plus one removable chip per active dimension.
 * value: { dim: [values] }; options: { dim: [values] }; supported: dims this section accepts.
 */
export default function FilterBar({ value, options, supported, onChange }) {
  const [open, setOpen] = useState(false);
  const [dim, setDim] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (!supported?.length) return null;

  const active = Object.entries(value ?? {}).filter(([d, values]) => values?.length && supported.includes(d));

  function toggle(d, v) {
    const current = value?.[d] ?? [];
    const nextValues = current.includes(v) ? current.filter((x) => x !== v) : [...current, v];
    const next = { ...value };
    if (nextValues.length) next[d] = nextValues;
    else delete next[d];
    onChange(next);
  }

  function remove(d) {
    const next = { ...value };
    delete next[d];
    onChange(next);
  }

  return (
    <div className="flex items-center gap-2 flex-wrap" ref={ref}>
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            setDim(null);
          }}
          className="px-3.5 py-1.5 rounded-lg text-[13px] font-medium bg-dark-surface text-dark-text border border-dark-border cursor-pointer font-sans hover:bg-dark-hover"
        >
          Add Filter
        </button>
        {open && (
          <div className="absolute left-0 top-full mt-1 z-20 min-w-[200px] max-h-[320px] overflow-y-auto rounded-lg border border-dark-border bg-dark-card shadow-lg py-1">
            {!dim &&
              supported.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDim(d)}
                  className="w-full text-left px-3 py-1.5 text-[13px] bg-transparent border-none text-dark-text cursor-pointer font-sans hover:bg-dark-hover"
                >
                  {FILTER_DIM_LABELS[d]}
                </button>
              ))}
            {dim && (
              <>
                <button
                  type="button"
                  onClick={() => setDim(null)}
                  className="w-full text-left px-3 py-1.5 text-[12px] bg-transparent border-none text-accent cursor-pointer font-sans"
                >
                  ‹ {FILTER_DIM_LABELS[dim]}
                </button>
                {(options?.[dim] ?? []).length === 0 && (
                  <p className="px-3 py-1.5 text-[12px] text-dark-dim m-0">No values in this range</p>
                )}
                {(options?.[dim] ?? []).map((v) => (
                  <label key={v} className="flex items-center gap-2 px-3 py-1.5 text-[13px] text-dark-text cursor-pointer hover:bg-dark-hover">
                    <input type="checkbox" checked={(value?.[dim] ?? []).includes(v)} onChange={() => toggle(dim, v)} />
                    {v}
                  </label>
                ))}
              </>
            )}
          </div>
        )}
      </div>
      {active.map(([d, values]) => (
        <span key={d} className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full text-[12px] bg-accent/15 text-accent">
          {`${FILTER_DIM_LABELS[d]}: ${values.join(", ")}`}
          <button
            type="button"
            aria-label={`Remove ${FILTER_DIM_LABELS[d]} filter`}
            onClick={() => remove(d)}
            className="w-4 h-4 inline-flex items-center justify-center rounded-full bg-transparent border-none text-accent cursor-pointer font-sans"
          >
            ×
          </button>
        </span>
      ))}
    </div>
  );
}
