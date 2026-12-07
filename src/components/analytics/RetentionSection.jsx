import CohortSection from "./CohortSection.jsx";

const INFO =
  "Percentage of devices that opened the app on each day after the download date. Only includes users who agreed to share data with developers.";

export default function RetentionSection(props) {
  return (
    <CohortSection
      {...props}
      path="retention"
      table={{ title: "Daily Retention", subtitle: "Opt-in Only", info: INFO, format: "percent" }}
    />
  );
}
