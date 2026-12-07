import { describe, it, expect, afterEach, vi } from "vitest";
import {
  ANALYTICS_NAV,
  ANALYTICS_SECTION_IDS,
  normalizeAnalyticsSection,
  sectionLabel,
} from "../../src/lib/analyticsNav.js";
import { getRouteFromPath } from "../../src/components/AppStoreManager.jsx";
import { fetchAnalytics } from "../../src/api/analytics.js";

afterEach(() => {
  window.history.pushState({}, "", "/");
  vi.unstubAllGlobals();
});

describe("ANALYTICS_NAV", () => {
  it("lists App Store Connect's sections in order", () => {
    expect(ANALYTICS_SECTION_IDS).toEqual([
      "overview",
      "sources", "product-pages", "in-app-events", "campaigns",
      "sales", "subscriptions", "cohorts", "offers",
      "retention", "metrics",
    ]);
    expect(ANALYTICS_NAV.map((n) => n.label)).toEqual(["Overview", "Acquisition", "Monetization", "Retention", "Metrics"]);
    expect(sectionLabel("product-pages")).toBe("Product Pages");
  });

  it("normalizes legacy section ids", () => {
    expect(normalizeAnalyticsSection("acquisition")).toBe("sources");
    expect(normalizeAnalyticsSection("usage")).toBe("metrics");
    expect(normalizeAnalyticsSection("downloads")).toBe("sales");
    expect(normalizeAnalyticsSection("benchmarks")).toBe("overview");
    expect(normalizeAnalyticsSection("app-clip")).toBe("overview");
    expect(normalizeAnalyticsSection(undefined)).toBe("overview");
  });

  it("every nav item id is routable", () => {
    for (const id of ANALYTICS_SECTION_IDS) {
      window.history.pushState({}, "", `/app/1/analytics/${id}`);
      expect(getRouteFromPath()).toMatchObject({ appId: "1", subPage: "analytics", section: id });
    }
  });
});

describe("fetchAnalytics", () => {
  function stub() {
    const fetch = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }

  it("encodes range, filters as JSON, end and metric", async () => {
    const fetch = stub();
    await fetchAnalytics("retention", "9", "acc", { range: { days: 7 }, filters: { territory: ["VN"] }, end: "2026-11-29" });
    const url = new URL(fetch.mock.calls[0][0], "http://x");
    expect(url.pathname).toBe("/api/apps/9/analytics/retention");
    expect(url.searchParams.get("accountId")).toBe("acc");
    expect(url.searchParams.get("days")).toBe("7");
    expect(JSON.parse(url.searchParams.get("filters"))).toEqual({ territory: ["VN"] });
    expect(url.searchParams.get("end")).toBe("2026-11-29");
  });

  it("omits empty filters", async () => {
    const fetch = stub();
    await fetchAnalytics("metric", "9", "acc", { filters: { territory: [] }, metric: "sessions", groupBy: "device" });
    const url = new URL(fetch.mock.calls[0][0], "http://x");
    expect(url.searchParams.has("filters")).toBe(false);
    expect(url.searchParams.get("metric")).toBe("sessions");
    expect(url.searchParams.get("groupBy")).toBe("device");
  });
});
