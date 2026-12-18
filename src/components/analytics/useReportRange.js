import { useEffect } from "react";

/** Tell the page which dates a response covered (`{ from, to }`), once they are known. */
export default function useReportRange(range, onRangeResolved) {
  const from = range?.from ?? null;
  const to = range?.to ?? null;
  useEffect(() => {
    if (from && to) onRangeResolved?.({ from, to });
  }, [from, to, onRangeResolved]);
}
