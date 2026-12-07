import ReportSection from "./ReportSection.jsx";
import { funnelTable } from "./acquisitionColumns.js";

export default function InAppEventsSection(props) {
  return <ReportSection {...props} section="in-app-events" tables={[funnelTable("In-App Event", "inAppEvent", "No In-App Event data")]} />;
}
