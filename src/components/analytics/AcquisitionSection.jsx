import ReportSection from "./ReportSection.jsx";

const COLUMNS = [
  { key: "impressions", label: "Impressions", format: "count" },
  { key: "downloads", label: "Downloads", format: "count" },
];

export default function AcquisitionSection(props) {
  return (
    <ReportSection
      {...props}
      section="acquisition"
      tables={[
        { title: "By Source Type", rows: (d) => d.breakdowns?.source ?? [], columns: COLUMNS },
        { title: "By Territory", rows: (d) => d.breakdowns?.territory ?? [], columns: COLUMNS, territory: true },
      ]}
    />
  );
}
