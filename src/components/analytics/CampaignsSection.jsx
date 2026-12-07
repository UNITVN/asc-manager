import ReportSection from "./ReportSection.jsx";
import { funnelTable } from "./acquisitionColumns.js";

const NO_CAMPAIGN_COLUMN =
  "Apple's engagement report has no campaign column; impressions and page views are not available per campaign.";

export default function CampaignsSection(props) {
  return (
    <ReportSection
      {...props}
      section="campaigns"
      tables={[funnelTable("Campaign", "campaign", "No campaign data")]}
      footer={(d) =>
        d.unavailable?.impressions === "not_in_report" && (
          <p className="text-[12px] text-dark-dim m-0">{NO_CAMPAIGN_COLUMN}</p>
        )
      }
    />
  );
}
