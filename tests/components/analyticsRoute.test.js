import { describe, it, expect, afterEach } from "vitest";
import { getRouteFromPath } from "../../src/components/AppStoreManager.jsx";

afterEach(() => window.history.pushState({}, "", "/"));

describe("analytics routes", () => {
  it("bare /analytics is the overview", () => {
    window.history.pushState({}, "", "/app/6822178568/analytics");
    expect(getRouteFromPath()).toMatchObject({ appId: "6822178568", subPage: "analytics", section: "overview" });
  });

  it("parses a section segment", () => {
    window.history.pushState({}, "", "/app/6822178568/analytics/subscriptions");
    expect(getRouteFromPath()).toMatchObject({ appId: "6822178568", subPage: "analytics", section: "subscriptions" });
  });

  it("unknown sections fall back to overview", () => {
    window.history.pushState({}, "", "/app/6822178568/analytics/bogus");
    expect(getRouteFromPath()).toMatchObject({ subPage: "analytics", section: "overview" });
  });
});

describe("final review", () => {
  it("I7: old /analytics/downloads links open Sales", () => {
    window.history.pushState({}, "", "/app/6822178568/analytics/downloads");
    expect(getRouteFromPath()).toMatchObject({ subPage: "analytics", section: "sales" });
  });
});
