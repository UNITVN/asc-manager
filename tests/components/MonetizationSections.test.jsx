import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../src/api/analytics.js", () => ({
  fetchAnalyticsSection: vi.fn(),
  fetchAnalytics: vi.fn(),
  enableAnalytics: vi.fn(),
}));
vi.mock("../../src/api/index.js", () => ({
  fetchAppSales: vi.fn(),
  fetchAppPurchaseMetrics: vi.fn(),
}));

import TrendChart from "../../src/components/analytics/TrendChart.jsx";
import MetricsExplorer from "../../src/components/analytics/MetricsExplorer.jsx";
import { UNAVAILABLE_TEXT } from "../../src/components/analytics/MetricTile.jsx";
import OffersSection from "../../src/components/analytics/OffersSection.jsx";
import SalesSection from "../../src/components/analytics/SalesSection.jsx";
import { fetchAnalytics, fetchAnalyticsSection } from "../../src/api/analytics.js";
import { fetchAppPurchaseMetrics, fetchAppSales } from "../../src/api/index.js";

const APP = { id: "1", accountId: "acc" };
const RANGE = { days: 30 };
const pts = (vals) => vals.map((value, i) => ({ date: `2026-12-0${i + 1}`, value }));

beforeEach(() => vi.clearAllMocks());

describe("TrendChart", () => {
  it("draws one path per extra series and a legend", () => {
    const { container } = render(
      <TrendChart
        series={pts([1, 2, 3])}
        label="Downloads"
        seriesLabel="US"
        extraSeries={[{ label: "VN", points: pts([3, 2, 1]) }, { label: "Other", points: pts([0, 1, 0]) }]}
      />,
    );
    expect(container.querySelectorAll("polyline")).toHaveLength(3);
    const legend = screen.getByRole("list", { name: "Legend" });
    expect(within(legend).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["US", "VN", "Other"]);
  });

  it("has no legend for a single series", () => {
    render(<TrendChart series={pts([1, 2])} label="Downloads" />);
    expect(screen.queryByRole("list", { name: "Legend" })).not.toBeInTheDocument();
  });
});

describe("MetricsExplorer", () => {
  it("disables View by App Version for Impressions and refetches by territory", async () => {
    fetchAnalytics.mockResolvedValue({
      state: "ready",
      series: [
        { label: "US", total: 10, daily: pts([4, 6]) },
        { label: "VN", total: 3, daily: pts([1, 2]) },
      ],
      unavailable: {},
    });
    render(<MetricsExplorer app={APP} range={RANGE} filters={{}} />);
    const viewBy = await screen.findByRole("combobox", { name: "View by" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Metric" }), "impressions");
    expect(within(viewBy).getByRole("option", { name: "App Version" })).toBeDisabled();
    expect(within(viewBy).getByRole("option", { name: "Territory" })).not.toBeDisabled();
    await userEvent.selectOptions(viewBy, "territory");
    await waitFor(() =>
      expect(fetchAnalytics).toHaveBeenLastCalledWith("metric", "1", "acc", { range: RANGE, filters: {}, metric: "impressions", groupBy: "territory" }),
    );
    const row = (await screen.findByRole("cell", { name: "US" })).closest("tr");
    expect(within(row).getAllByRole("cell").map((c) => c.textContent)).toEqual(["US", "10"]);
  });

  it("resets View by when the new metric cannot use it", async () => {
    fetchAnalytics.mockResolvedValue({ state: "ready", series: [], unavailable: {} });
    render(<MetricsExplorer app={APP} range={RANGE} filters={{}} />);
    const viewBy = await screen.findByRole("combobox", { name: "View by" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Metric" }), "sessions");
    await userEvent.selectOptions(viewBy, "appVersion");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Metric" }), "impressions");
    expect(viewBy).toHaveValue("none");
  });

  const byTerritory = {
    state: "ready",
    rows: [{ key: "VN", impressions: 700, pageViews: 70, downloads: 35, firstTime: 28, conversionRate: 0.1 }],
    unavailable: {},
  };
  const reply = (territory) => async (path) =>
    path === "custom-territory" ? territory : { state: "ready", series: [], unavailable: {} };

  it("Custom by Territory shows the five metrics per territory", async () => {
    fetchAnalytics.mockImplementation(reply(byTerritory));
    render(<MetricsExplorer app={APP} range={RANGE} filters={{}} />);
    const metric = await screen.findByRole("combobox", { name: "Metric" });
    expect(within(metric).getByRole("group", { name: "Custom" })).toBeInTheDocument();
    await userEvent.selectOptions(metric, "Custom by Territory");

    const row = (await screen.findByRole("cell", { name: "Vietnam" })).closest("tr");
    expect(within(row).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Vietnam", "700", "70", "10.00%", "35", "28"]);
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(
      ["Name", "Impressions", "Page Views", "Conversion Rate", "Downloads", "First-Time Downloads"],
    );
    expect(screen.queryByRole("combobox", { name: "View by" })).not.toBeInTheDocument();
    expect(fetchAnalytics).toHaveBeenLastCalledWith("custom-territory", "1", "acc", { range: RANGE, filters: {} });
  });

  it("brings View by back and never requests metric=customTerritory", async () => {
    fetchAnalytics.mockImplementation(reply(byTerritory));
    render(<MetricsExplorer app={APP} range={RANGE} filters={{}} />);
    const metric = await screen.findByRole("combobox", { name: "Metric" });
    await userEvent.selectOptions(metric, "Custom by Territory");
    await userEvent.selectOptions(metric, "impressions");
    expect(screen.getByRole("combobox", { name: "View by" })).toBeInTheDocument();
    expect(fetchAnalytics.mock.calls.some(([, , , q]) => q.metric === "customTerritory")).toBe(false);
  });

  it("shows why the territory table is empty under an unsupported filter", async () => {
    fetchAnalytics.mockImplementation(
      reply({ state: "ready", rows: [], unavailable: { impressions: "filter_unsupported" } }),
    );
    render(<MetricsExplorer app={APP} range={RANGE} filters={{}} />);
    await userEvent.selectOptions(await screen.findByRole("combobox", { name: "Metric" }), "Custom by Territory");
    expect(await screen.findByText(UNAVAILABLE_TEXT.filter_unsupported)).toBeInTheDocument();
  });
});

describe("OffersSection", () => {
  it("lists offers with conversion rate", async () => {
    fetchAnalyticsSection.mockResolvedValue({
      range: { from: "2026-12-05", to: "2026-12-06", days: 2 },
      totals: { offerStarts: 5, conversions: 1, conversionRate: 0.2 },
      previousTotals: { offerStarts: 4, conversions: 1, conversionRate: 0.25 },
      daily: [{ date: "2026-12-06", offerStarts: 5, conversions: 1 }],
      byOffer: [{ key: "Free Trial", type: "Free Trial", offerStarts: 4, conversions: 1, conversionRate: 0.25 }],
    });
    render(<OffersSection app={APP} range={RANGE} filters={{}} />);
    const row = (await screen.findAllByText("Free Trial", { selector: "td" }))[0].closest("tr");
    expect(within(row).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Free Trial", "Free Trial", "4", "1", "25.00%"]);
    expect(screen.getByRole("button", { name: /^Offer Starts/ })).toHaveTextContent("5");
  });

  it("shows the filter reason when totals are unavailable", async () => {
    fetchAnalyticsSection.mockResolvedValue({ totals: null, byOffer: [], daily: [], unavailable: { offers: "filter_unsupported" } });
    render(<OffersSection app={APP} range={RANGE} filters={{ territory: ["US"] }} />);
    expect(await screen.findByText(/Not available for this filter/)).toBeInTheDocument();
  });
});

describe("SalesSection", () => {
  const sales = {
    range: { from: "2026-12-05", to: "2026-12-06", days: 2 },
    totals: { salesUsdDisplay: 10, proceedsUsdDisplay: 7, downloads: 4, redownloads: 1, updates: 2 },
    daily: [{ date: "2026-12-06", salesUsdDisplay: 10, proceedsUsdDisplay: 7, downloads: 4, redownloads: 1, updates: 2 }],
    territories: [],
    freshness: { missingDates: [] },
  };

  it("renders the Purchases block and passes filters", async () => {
    fetchAppSales.mockResolvedValue(sales);
    fetchAppPurchaseMetrics.mockResolvedValue({ totals: { units: 1 }, daily: [], products: [] });
    render(<SalesSection app={APP} range={RANGE} filters={{ territory: ["US"] }} />);
    expect(await screen.findByRole("heading", { name: "Purchases" })).toBeInTheDocument();
    expect(fetchAppSales).toHaveBeenCalledWith("1", "acc", { ...RANGE, filters: { territory: ["US"] } });
  });

  it("In-App Purchases tile is unavailable, not unfiltered, while a filter is active", async () => {
    fetchAppSales.mockResolvedValue(sales);
    fetchAppPurchaseMetrics.mockResolvedValue({ totals: { units: 9 }, daily: [], products: [] });
    render(<SalesSection app={APP} range={RANGE} filters={{ territory: ["VN"] }} />);
    const tile = await screen.findByRole("button", { name: /^In-App Purchases/ });
    expect(tile).toHaveTextContent(/Not available for this filter/);
    expect(tile).not.toHaveTextContent("9");
  });

  it("shows the filter reason when Sales cannot be filtered", async () => {
    fetchAppSales.mockResolvedValue({ ...sales, totals: null, daily: [], unavailable: { sales: "filter_unsupported" } });
    fetchAppPurchaseMetrics.mockResolvedValue({ totals: { units: 0 }, daily: [], products: [] });
    render(<SalesSection app={APP} range={RANGE} filters={{ sourceType: ["App Referrer"] }} />);
    expect(await screen.findByText(/Not available for this filter/)).toBeInTheDocument();
  });
});
