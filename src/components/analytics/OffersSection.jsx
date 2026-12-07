import ReportSection from "./ReportSection.jsx";

const COLUMNS = [
  { key: "type", label: "Type", format: "text" },
  { key: "offerStarts", label: "Starts", format: "count" },
  { key: "conversions", label: "Conversions", format: "count" },
  { key: "conversionRate", label: "Conversion Rate", format: "percent" },
];

export default function OffersSection(props) {
  return (
    <ReportSection
      {...props}
      section="offers"
      tables={[{ title: "Offers", rows: (d) => d.byOffer ?? [], columns: COLUMNS, sortKey: "offerStarts", emptyText: "No subscription offers in this period" }]}
    />
  );
}
