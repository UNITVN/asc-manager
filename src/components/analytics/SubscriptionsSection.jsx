import ReportSection from "./ReportSection.jsx";

const COLUMNS = [
  { key: "activePlans", label: "Active Plans", format: "count" },
  { key: "paidPlans", label: "Paid Plans", format: "count" },
  { key: "mrrUsd", label: "MRR", format: "usd" },
];

export default function SubscriptionsSection(props) {
  return (
    <ReportSection
      {...props}
      section="subscriptions"
      tables={[{ title: "By Subscription", rows: (d) => d.byProduct ?? [], columns: COLUMNS }]}
      chartNote={(d) => `Active plan counts are a snapshot${d.snapshotDate ? ` as of ${d.snapshotDate}` : ""}; no daily trend.`}
      footer={(d) =>
        d.unknownCurrencies?.length > 0 ? (
          <p className="text-[11px] text-warning m-0">Excluded from MRR (unknown FX): {d.unknownCurrencies.join(", ")}</p>
        ) : null
      }
    />
  );
}
