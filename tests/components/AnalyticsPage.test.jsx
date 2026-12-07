import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../src/api/analytics.js", () => ({
  fetchAnalyticsStatus: vi.fn(),
  enableAnalytics: vi.fn(),
  fetchAnalyticsSection: vi.fn(),
}));

vi.mock("../../src/api/index.js", () => ({
  fetchAppSales: vi.fn(),
  fetchAppPurchaseMetrics: vi.fn(),
  setVendorNumber: vi.fn(),
}));

import AnalyticsPage from "../../src/components/AnalyticsPage.jsx";
import { fetchAnalyticsStatus, enableAnalytics, fetchAnalyticsSection } from "../../src/api/analytics.js";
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
  fetchAnalyticsStatus.mockResolvedValue({ state: "ready", latestDate: "2026-12-06" });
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
    expect(fetchAnalyticsSection).toHaveBeenCalledWith("overview", APP.id, APP.accountId, { days: 30 });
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
    await waitFor(() => expect(fetchAnalyticsSection.mock.calls.filter(([s]) => s === "acquisition").length).toBe(2));
  });

  it("Enable button is hidden for viewers", async () => {
    fetchAnalyticsSection.mockResolvedValue({ state: "not_requested", totals: null });
    render(<Harness initial="acquisition" canEdit={false} />);
    expect(await screen.findByText(/not enabled/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enable App Analytics" })).not.toBeInTheDocument();
  });

  it("switching sidebar to Usage fetches usage with current range", async () => {
    render(<Harness />);
    await screen.findByRole("button", { name: /^Impressions/ });
    await userEvent.click(screen.getByRole("button", { name: "7d" }));
    await userEvent.click(screen.getByRole("button", { name: "Usage" }));
    await waitFor(() =>
      expect(fetchAnalyticsSection).toHaveBeenCalledWith("usage", APP.id, APP.accountId, { days: 7 }),
    );
    expect(screen.getByRole("heading", { name: "Usage" })).toBeInTheDocument();
  });

  it("selecting Conversion Rate tile shows chart labelled Conversion Rate", async () => {
    render(<Harness />);
    await userEvent.click(await screen.findByRole("button", { name: /^Conversion Rate/ }));
    expect(screen.getByRole("img", { name: "Conversion Rate trend" })).toBeInTheDocument();
  });

  it("access denied explains the Admin role", async () => {
    const err = Object.assign(new Error("needs admin"), { code: "ANALYTICS_ACCESS_DENIED", status: 403 });
    fetchAnalyticsSection.mockRejectedValue(err);
    render(<Harness initial="usage" />);
    expect(await screen.findByText(/needs the Admin role/)).toBeInTheDocument();
  });
});
