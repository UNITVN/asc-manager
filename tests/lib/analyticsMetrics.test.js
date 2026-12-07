import { describe, it, expect } from "vitest";
import {
  percentChange,
  formatPercentChange,
  formatMetric,
  SECTION_METRICS,
  toSeries,
} from "../../src/lib/analyticsMetrics.js";

describe("percentChange", () => {
  it("returns null when previous is 0", () => {
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(10, null)).toBeNull();
    expect(percentChange(null, 5)).toBeNull();
  });
  it("is relative to previous", () => {
    expect(percentChange(110, 100)).toBeCloseTo(0.1);
    expect(percentChange(97, 100)).toBeCloseTo(-0.03);
  });
});

describe("formatPercentChange", () => {
  it("signs and one decimal", () => {
    expect(formatPercentChange(0.125)).toBe("+12.5%");
    expect(formatPercentChange(-0.03)).toBe("-3.0%");
    expect(formatPercentChange(0)).toBe("0.0%");
    expect(formatPercentChange(null)).toBe("—");
  });
});

describe("formatMetric", () => {
  it("formats percent from a ratio", () => {
    expect(formatMetric(0.0321, "percent")).toBe("3.21%");
  });
  it("compacts large counts", () => {
    expect(formatMetric(12345, "count")).toBe("12.3K");
    expect(formatMetric(3_400_000, "count")).toBe("3.4M");
    expect(formatMetric(9999, "count")).toBe("9,999");
  });
  it("formats usd", () => {
    expect(formatMetric(12.5, "usd")).toMatch(/12\.50/);
  });
  it("renders null as a dash", () => {
    expect(formatMetric(null, "usd")).toBe("—");
    expect(formatMetric(undefined, "count")).toBe("—");
  });
});

describe("SECTION_METRICS", () => {
  it("every key is unique per section", () => {
    for (const metrics of Object.values(SECTION_METRICS)) {
      const keys = metrics.map((m) => m.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
  it("uses App Store Connect labels", () => {
    expect(SECTION_METRICS.acquisition.find((m) => m.key === "conversionRate")).toMatchObject({
      label: "Conversion Rate",
      format: "percent",
    });
    expect(SECTION_METRICS.overview.map((m) => m.key)).toEqual([
      "impressions", "pageViews", "conversionRate", "totalDownloads", "proceedsUsd", "sessions", "crashes", "activePlans",
    ]);
  });
});

describe("toSeries", () => {
  it("picks one key per day", () => {
    expect(toSeries([{ date: "2026-12-01", a: 1, b: 2 }], "b")).toEqual([{ date: "2026-12-01", value: 2 }]);
  });
});
