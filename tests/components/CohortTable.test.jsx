import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../src/api/analytics.js", () => ({
  fetchAnalytics: vi.fn(),
  enableAnalytics: vi.fn(),
}));

import CohortTable, { formatCohortPercent } from "../../src/components/analytics/CohortTable.jsx";
import DateNavigator from "../../src/components/analytics/DateNavigator.jsx";
import RetentionSection from "../../src/components/analytics/RetentionSection.jsx";
import CohortsSection from "../../src/components/analytics/CohortsSection.jsx";
import { fetchAnalytics } from "../../src/api/analytics.js";

const APP = { id: "1", accountId: "acc" };

beforeEach(() => vi.clearAllMocks());

describe("formatCohortPercent", () => {
  it("trims like ASC", () => {
    expect(formatCohortPercent(0.069)).toBe("6.9%");
    expect(formatCohortPercent(0.0452)).toBe("4.52%");
    expect(formatCohortPercent(0.196)).toBe("19.6%");
    expect(formatCohortPercent(0.01)).toBe("1%");
    expect(formatCohortPercent(0.4)).toBe("40%");
  });
});

describe("CohortTable", () => {
  const props = {
    title: "Daily Retention",
    subtitle: "Opt-in Only",
    maxDay: 3,
    format: "percent",
    average: { devices: 63, values: [0.069, 0.0452, null] },
    cohorts: [
      { date: "2026-10-31", devices: 38, values: [0.105, 0, null] },
      { date: "2026-11-01", devices: 0, values: [null, null, null] },
    ],
  };

  it("renders Average row first then cohort rows with devices", () => {
    render(<CohortTable {...props} />);
    const rows = screen.getAllByRole("row").filter((r) => within(r).queryAllByRole("cell").length);
    expect(within(rows[0]).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Average", "63", "6.9%", "4.52%", ""]);
    expect(within(rows[1]).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Oct 31", "38", "10.5%", "", ""]);
    expect(within(rows[2]).getAllByRole("cell").map((c) => c.textContent)).toEqual(["Nov 1", "0", "", "", ""]);
    expect(screen.getAllByRole("columnheader").map((c) => c.textContent)).toEqual(["Date", "Devices", "1", "2", "3"]);
    expect(screen.getByText("DAILY RETENTION")).toBeInTheDocument();
    expect(screen.getByText("Opt-in Only")).toBeInTheDocument();
  });

  it("null and zero cells render empty and unshaded", () => {
    render(<CohortTable {...props} />);
    const row = screen.getAllByRole("row").find((r) => r.textContent.startsWith("Oct 31"));
    const cells = within(row).getAllByRole("cell");
    expect(cells[2].style.backgroundColor).not.toBe("");
    expect(cells[3].style.backgroundColor).toBe("");
    expect(cells[4].style.backgroundColor).toBe("");
  });
});

describe("DateNavigator", () => {
  it("disables next at latest and steps back one day", async () => {
    const onChange = vi.fn();
    render(<DateNavigator value="2026-11-29" latest="2026-11-29" earliest="2026-09-01" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "November 29" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next day" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Previous day" }));
    expect(onChange).toHaveBeenCalledWith("2026-11-28");
  });

  it("disables previous at earliest", () => {
    render(<DateNavigator value="2026-09-01" latest="2026-11-29" earliest="2026-09-01" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Previous day" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next day" })).not.toBeDisabled();
  });
});

const retention = (end) => ({
  state: "ready",
  end,
  latestDate: "2026-11-29",
  maxDay: 2,
  cohorts: [{ date: end, devices: 4, values: [0.25, null] }],
  average: { devices: 4, values: [0.25, null] },
  unavailable: {},
});

describe("RetentionSection", () => {
  it("loads the newest cohorts, then the day before when stepping back", async () => {
    fetchAnalytics.mockImplementation(async (_p, _a, _c, { end }) => retention(end ?? "2026-11-29"));
    render(<RetentionSection app={APP} filters={{ device: ["iPhone"] }} canEdit />);
    expect(await screen.findByText("DAILY RETENTION")).toBeInTheDocument();
    expect(fetchAnalytics).toHaveBeenCalledWith("retention", "1", "acc", { end: undefined, filters: { device: ["iPhone"] } });
    await userEvent.click(screen.getByRole("button", { name: "Previous day" }));
    expect(await screen.findByRole("button", { name: "November 28" })).toBeInTheDocument();
    expect(fetchAnalytics).toHaveBeenLastCalledWith("retention", "1", "acc", { end: "2026-11-28", filters: { device: ["iPhone"] } });
  });

  it("shows the reason when the filter is not supported", async () => {
    fetchAnalytics.mockResolvedValue({ ...retention("2026-11-29"), cohorts: [], average: null, unavailable: { retention: "filter_unsupported" } });
    render(<RetentionSection app={APP} filters={{}} canEdit />);
    expect(await screen.findByText(/Not available for this filter/)).toBeInTheDocument();
  });

  it("shows the setup banner when reports are pending", async () => {
    fetchAnalytics.mockResolvedValue({ state: "pending" });
    render(<RetentionSection app={APP} filters={{}} canEdit />);
    expect(await screen.findByText(/Apple is preparing reports/)).toBeInTheDocument();
  });
});

describe("CohortsSection", () => {
  it("switches metric to Proceeds per Download", async () => {
    fetchAnalytics.mockImplementation(async () => retention("2026-11-29"));
    render(<CohortsSection app={APP} filters={{}} canEdit />);
    await screen.findByRole("button", { name: "Download to Paid" });
    await userEvent.click(screen.getByRole("button", { name: "Proceeds per Download" }));
    expect(fetchAnalytics).toHaveBeenLastCalledWith("cohorts", "1", "acc", { end: undefined, filters: {}, metric: "proceedsPerDownload" });
  });
});
