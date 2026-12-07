import { useState } from "react";
import CohortSection from "./CohortSection.jsx";

const METRICS = [
  {
    id: "downloadToPaid",
    label: "Download to Paid",
    format: "percent",
    info:
      "Paying users within N days of download ÷ that date's downloads. Apple reports paying users per day, so someone who pays on several days counts once per day.",
  },
  {
    id: "proceedsPerDownload",
    label: "Proceeds per Download",
    format: "usd",
    info: "Cumulative proceeds (USD) within N days of download, divided by that date's downloads.",
  },
];

export default function CohortsSection(props) {
  const [metric, setMetric] = useState(METRICS[0].id);
  const current = METRICS.find((m) => m.id === metric);
  const controls = (
    <div className="inline-flex rounded-lg border border-dark-border overflow-hidden" role="group" aria-label="Cohort metric">
      {METRICS.map((m) => (
        <button
          key={m.id}
          type="button"
          aria-pressed={m.id === metric}
          onClick={() => setMetric(m.id)}
          className={`px-3 py-1.5 text-[12px] font-semibold border-none cursor-pointer font-sans ${
            m.id === metric ? "bg-accent text-white" : "bg-dark-surface text-dark-dim"
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
  return (
    <CohortSection
      {...props}
      path="cohorts"
      params={{ metric }}
      controls={controls}
      table={{ title: current.label, subtitle: "By download date", info: current.info, format: current.format }}
    />
  );
}
