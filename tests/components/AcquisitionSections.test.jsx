import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("../../src/api/analytics.js", () => ({
  fetchAnalyticsSection: vi.fn(),
  enableAnalytics: vi.fn(),
}));

import SourcesSection from "../../src/components/analytics/SourcesSection.jsx";
import ProductPagesSection from "../../src/components/analytics/ProductPagesSection.jsx";
import InAppEventsSection from "../../src/components/analytics/InAppEventsSection.jsx";
import CampaignsSection from "../../src/components/analytics/CampaignsSection.jsx";
import { fetchAnalyticsSection } from "../../src/api/analytics.js";

const APP = { id: "1", accountId: "acc" };
const RANGE = { days: 30 };
const base = (over) => ({
  state: "ready",
  range: { from: "2026-12-05", to: "2026-12-06", days: 2 },
  totals: { impressions: 100, uniqueImpressions: 80, pageViews: 10, totalDownloads: 8, conversionRate: 0.1 },
  previousTotals: { impressions: 90, uniqueImpressions: 70, pageViews: 9, totalDownloads: 7, conversionRate: 0.1 },
  daily: [{ date: "2026-12-06", impressions: 100, totalDownloads: 8, conversionRate: 0.1 }],
  tables: {},
  unavailable: {},
  missingDates: [],
  ...over,
});

beforeEach(() => vi.clearAllMocks());

function table(title) {
  return screen.getByText(title).closest("div");
}

describe("acquisition sections", () => {
  it("Sources renders source-type and referrer tables", async () => {
    fetchAnalyticsSection.mockResolvedValue(base({
      tables: {
        sourceType: [{ key: "App Store Search", impressions: 70, pageViews: 7, downloads: 5, conversionRate: 0.1 }],
        appReferrer: [{ key: "com.facebook.Facebook", downloads: 2 }],
        webReferrer: [{ key: "example.com", downloads: 1 }],
      },
    }));
    render(<SourcesSection app={APP} range={RANGE} filters={{}} />);
    expect(await screen.findByText("Source Type")).toBeInTheDocument();
    expect(within(table("Source Type")).getByText("App Store Search")).toBeInTheDocument();
    expect(within(table("Source Type")).getByText("10.00%")).toBeInTheDocument();
    expect(within(table("Top App Referrers")).getByText("com.facebook.Facebook")).toBeInTheDocument();
    expect(within(table("Top Web Referrers")).getByText("example.com")).toBeInTheDocument();
    expect(fetchAnalyticsSection).toHaveBeenCalledWith("sources", "1", "acc", RANGE, {});
  });

  it("Campaigns shows not-in-report note and dashes for impressions", async () => {
    fetchAnalyticsSection.mockResolvedValue(base({
      totals: { impressions: null, uniqueImpressions: null, pageViews: null, totalDownloads: 14, conversionRate: null },
      unavailable: { impressions: "not_in_report", pageViews: "not_in_report", conversionRate: "not_in_report" },
      tables: { campaign: [{ key: "launch", impressions: null, pageViews: null, downloads: 14, conversionRate: null }] },
    }));
    render(<CampaignsSection app={APP} range={RANGE} filters={{}} />);
    expect(await screen.findByText(/no campaign column/)).toBeInTheDocument();
    const row = within(table("Campaign")).getByText("launch").closest("tr");
    expect(within(row).getAllByRole("cell").map((c) => c.textContent)).toEqual(["launch", "—", "—", "14", "—"]);
    expect(screen.getByRole("button", { name: /^Impressions/ })).toHaveTextContent(/Not in Apple's report/);
  });

  it("Product Pages shows empty state", async () => {
    fetchAnalyticsSection.mockResolvedValue(base({ tables: { productPage: [] } }));
    render(<ProductPagesSection app={APP} range={RANGE} filters={{}} />);
    expect(await screen.findByText("No product page data")).toBeInTheDocument();
  });

  it("In-App Events fetches its section and lists events", async () => {
    fetchAnalyticsSection.mockResolvedValue(base({
      tables: { inAppEvent: [{ key: "Black Friday", impressions: 21, pageViews: 0, downloads: 7, conversionRate: 1 / 3 }] },
    }));
    render(<InAppEventsSection app={APP} range={RANGE} filters={{ territory: ["US"] }} />);
    expect(await screen.findByText("Black Friday")).toBeInTheDocument();
    expect(fetchAnalyticsSection).toHaveBeenCalledWith("in-app-events", "1", "acc", RANGE, { territory: ["US"] });
  });
});
