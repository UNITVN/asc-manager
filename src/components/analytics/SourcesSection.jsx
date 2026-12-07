import ReportSection from "./ReportSection.jsx";
import { DOWNLOAD_COLUMNS, funnelTable } from "./acquisitionColumns.js";

export default function SourcesSection(props) {
  return (
    <ReportSection
      {...props}
      section="sources"
      tables={[
        funnelTable("Source Type", "sourceType", "No source data"),
        { title: "Top App Referrers", rows: (d) => d.tables?.appReferrer ?? [], columns: DOWNLOAD_COLUMNS, emptyText: "No app referrers" },
        { title: "Top Web Referrers", rows: (d) => d.tables?.webReferrer ?? [], columns: DOWNLOAD_COLUMNS, emptyText: "No web referrers" },
      ]}
    />
  );
}
