import ReportSection from "./ReportSection.jsx";

const COLUMNS = [
  { key: "sessions", label: "Sessions", format: "count" },
  { key: "installs", label: "Installations", format: "count" },
  { key: "crashes", label: "Crashes", format: "count" },
];

export default function UsageSection(props) {
  return (
    <ReportSection
      {...props}
      section="usage"
      tables={[
        { title: "By App Version", rows: (d) => d.breakdowns?.appVersion ?? [], columns: COLUMNS },
        { title: "By Device", rows: (d) => d.breakdowns?.device ?? [], columns: COLUMNS },
      ]}
    />
  );
}
