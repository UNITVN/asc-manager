import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../src/api/analytics.js", () => ({
  fetchAnalyticsStatus: vi.fn(),
  enableAnalytics: vi.fn(),
  fetchAnalyticsSection: vi.fn(),
  fetchAnalytics: vi.fn(),
}));

vi.mock("../../src/api/index.js", () => ({
  fetchAppSales: vi.fn(),
  fetchAppPurchaseMetrics: vi.fn(),
  setVendorNumber: vi.fn(),
}));

import AnalyticsPage from "../../src/components/AnalyticsPage.jsx";
import { fetchAnalyticsStatus, enableAnalytics, fetchAnalyticsSection, fetchAnalytics } from "../../src/api/analytics.js";
import { SECTION_METRICS } from "../../src/lib/analyticsMetrics.js";

const APP = { id: "6822178568", accountId: "acc-1", name: "My App" };

function overviewTiles() {
  const tiles = {};
  for (const m of SECTION_METRICS.overview) {
    tiles[m.key] = {
      value: m.format === "percent" ? 0.05 : 100,
      previous: 50,
      daily: [{ date: "2026-12-05", value: 1 }, { date: "2026-12-06", value: m.format === "percent" ? 0.05 : 2 }],
    };
  }
  return tiles;
}

function Harness({ initial = "overview", canEdit = true }) {
  const [section, setSection] = useState(initial);
  return (
    <AnalyticsPage app={APP} isAdmin={false} canEdit={canEdit} isMobile={false} section={section} onSectionChange={setSection} />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchAnalyticsStatus.mockResolvedValue({ state: "ready", latestDate: "2026-12-06", features: { inAppEvents: false } });
  fetchAnalytics.mockImplementation(async (path) => (path === "filters" ? { territory: ["US", "VN"], device: ["iPhone"] } : {}));
  fetchAnalyticsSection.mockImplementation(async (section) => {
    if (section === "overview") {
      return { range: { from: "2026-12-05", to: "2026-12-06", days: 2 }, tiles: overviewTiles() };
    }
    return { state: "ready", range: { from: "2026-12-05", to: "2026-12-06", days: 2 }, totals: {}, previousTotals: {}, daily: [], breakdowns: {} };
  });
});

describe("AnalyticsPage", () => {
  it("defaults to Overview and renders 8 tiles", async () => {
    render(<Harness />);
    for (const m of SECTION_METRICS.overview) {
      expect(await screen.findByRole("button", { name: new RegExp(`^${m.label}`) })).toBeInTheDocument();
    }
    expect(fetchAnalyticsSection).toHaveBeenCalledWith("overview", APP.id, APP.accountId, { days: 30 }, {});
  });

  it("shows preparing state", async () => {
    fetchAnalyticsSection.mockResolvedValue({ state: "pending", totals: null });
    render(<Harness initial="acquisition" />);
    expect(await screen.findByText(/Apple is preparing reports/)).toBeInTheDocument();
  });

  it("Enable button calls enableAnalytics for editors", async () => {
    fetchAnalyticsSection.mockResolvedValue({ state: "not_requested", totals: null });
    enableAnalytics.mockResolvedValue({ state: "pending", created: true });
    render(<Harness initial="acquisition" />);
    await userEvent.click(await screen.findByRole("button", { name: "Enable App Analytics" }));
    expect(enableAnalytics).toHaveBeenCalledWith(APP.id, APP.accountId);
    await waitFor(() => expect(fetchAnalyticsSection.mock.calls.filter(([s]) => s === "sources").length).toBe(2));
  });

  it("Enable button is hidden for viewers", async () => {
    fetchAnalyticsSection.mockResolvedValue({ state: "not_requested", totals: null });
    render(<Harness initial="acquisition" canEdit={false} />);
    expect(await screen.findByText(/not enabled/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enable App Analytics" })).not.toBeInTheDocument();
  });

  it("switching sidebar to Subscriptions fetches it with current range", async () => {
    render(<Harness />);
    await screen.findByRole("button", { name: /^Impressions/ });
    await userEvent.click(screen.getByRole("button", { name: "7d" }));
    await userEvent.click(screen.getByRole("button", { name: "Subscriptions" }));
    await waitFor(() =>
      expect(fetchAnalyticsSection.mock.calls.some(([s, , , r]) => s === "subscriptions" && r?.days === 7)).toBe(true),
    );
    expect(screen.getByRole("heading", { name: "Subscriptions" })).toBeInTheDocument();
  });

  it("filters reach the section and unsupported dims drop when the section changes", async () => {
    render(<Harness />);
    await screen.findByRole("button", { name: /^Impressions/ });
    await userEvent.click(screen.getByRole("button", { name: "Add Filter" }));
    await userEvent.click(screen.getByRole("button", { name: "Device" }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "iPhone" }));
    await waitFor(() =>
      expect(fetchAnalyticsSection).toHaveBeenCalledWith("overview", APP.id, APP.accountId, { days: 30 }, { device: ["iPhone"] }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Subscriptions" }));
    await waitFor(() =>
      expect(fetchAnalyticsSection).toHaveBeenLastCalledWith("subscriptions", APP.id, APP.accountId, { days: 30 }, {}),
    );
    expect(screen.queryByText("Device: iPhone")).not.toBeInTheDocument();
  });

  it("fills From/To with the dates the default 30-day range resolved to", async () => {
    render(<Harness />);
    await waitFor(() => expect(screen.getByLabelText("From")).toHaveValue("2026-12-05"));
    expect(screen.getByLabelText("To")).toHaveValue("2026-12-06");
  });

  it("Metrics renders the metric explorer", async () => {
    render(<Harness initial="metrics" />);
    expect(await screen.findByRole("combobox", { name: "Metric" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "View by" })).toBeInTheDocument();
  });

  it("In-App Events is disabled until status reports the feature", async () => {
    render(<Harness />);
    await waitFor(() => expect(screen.getByRole("button", { name: "In-App Events" })).toHaveAttribute("aria-disabled", "true"));
  });

  it("selecting Conversion Rate tile shows chart labelled Conversion Rate", async () => {
    render(<Harness />);
    await userEvent.click(await screen.findByRole("button", { name: /^Conversion Rate/ }));
    expect(screen.getByRole("img", { name: "Conversion Rate trend" })).toBeInTheDocument();
  });

  it("access denied explains the Admin role", async () => {
    const err = Object.assign(new Error("needs admin"), { code: "ANALYTICS_ACCESS_DENIED", status: 403 });
    fetchAnalyticsSection.mockRejectedValue(err);
    render(<Harness initial="sources" />);
    expect(await screen.findByText(/needs the Admin role/)).toBeInTheDocument();
  });
});

describe("final review", () => {
  it("I3: a pending report kind shows preparing on its tiles, not zero", async () => {
    fetchAnalyticsSection.mockResolvedValue({
      state: "ready",
      range: { from: "2026-12-05", to: "2026-12-06", days: 2 },
      totals: { impressions: 70, totalDownloads: null, conversionRate: null },
      previousTotals: { impressions: 60, totalDownloads: null, conversionRate: null },
      daily: [{ date: "2026-12-06", impressions: 70, totalDownloads: null, conversionRate: null }],
      breakdowns: {},
      unavailable: { totalDownloads: "analytics_pending", conversionRate: "analytics_pending" },
    });
    render(<Harness initial="acquisition" />);
    const tile = await screen.findByRole("button", { name: /^Total Downloads/ });
    expect(tile).toHaveTextContent(/preparing reports/i);
    expect(screen.getByRole("button", { name: /^Impressions/ })).toHaveTextContent("70");
  });

  it("I7: Sales shows Sales & Trends downloads", async () => {
    const { fetchAppSales, fetchAppPurchaseMetrics } = await import("../../src/api/index.js");
    fetchAppSales.mockResolvedValue({
      range: { from: "2026-12-05", to: "2026-12-06", days: 2 },
      totals: { salesUsdDisplay: 10, proceedsUsdDisplay: 7, downloads: 42, redownloads: 3, updates: 9 },
      daily: [{ date: "2026-12-06", salesUsdDisplay: 10, proceedsUsdDisplay: 7, downloads: 42, redownloads: 3, updates: 9 }],
      territories: [],
      freshness: { missingDates: [] },
    });
    fetchAppPurchaseMetrics.mockResolvedValue({ totals: { units: 1 }, daily: [], products: [] });
    render(<Harness initial="sales" />);
    expect(await screen.findByRole("button", { name: /^Downloads/ })).toHaveTextContent("42");
    expect(screen.getByRole("button", { name: /^Updates/ })).toHaveTextContent("9");
  });
});
