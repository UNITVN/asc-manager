import { describe, it, expect } from "vitest";
import { buildChartGeometry } from "../../src/lib/chartGeometry.js";

const fmt = (v) => String(v);

describe("buildChartGeometry", () => {
  it("single point centers x", () => {
    const g = buildChartGeometry([{ date: "2026-12-01", value: 5 }], { formatAxis: fmt });
    const plotW = g.width - g.pad.left - g.pad.right;
    expect(g.points[0].x).toBeCloseTo(g.pad.left + plotW / 2);
  });

  it("yTicks are 0..niceMax in 5 steps", () => {
    const g = buildChartGeometry(
      [{ date: "2026-12-01", value: 3 }, { date: "2026-12-02", value: 37 }],
      { formatAxis: fmt },
    );
    expect(g.niceMax).toBe(40);
    expect(g.yTicks.map((t) => t.value)).toEqual([0, 10, 20, 30, 40]);
  });

  it("keeps fractional scales for ratios", () => {
    const g = buildChartGeometry([{ date: "2026-12-01", value: 0.03 }], { formatAxis: fmt });
    expect(g.niceMax).toBeLessThan(1);
    expect(g.niceMax).toBeGreaterThanOrEqual(0.03);
  });

  it("accepts a custom niceMax", () => {
    const g = buildChartGeometry([{ date: "2026-12-01", value: 0.3 }], { formatAxis: fmt, niceMax: () => 1 });
    expect(g.niceMax).toBe(1);
  });

  it("builds a polyline through every point", () => {
    const g = buildChartGeometry(
      [{ date: "a", value: 1 }, { date: "b", value: 2 }, { date: "c", value: 3 }],
      { formatAxis: fmt },
    );
    expect(g.line.split(" ")).toHaveLength(3);
    expect(g.xLabels.length).toBeGreaterThan(0);
  });
});
