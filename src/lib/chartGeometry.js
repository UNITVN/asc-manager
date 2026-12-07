import { computeChartNiceMax, estimateChartLeftPad, formatAxisDate } from "./salesMetrics.js";

/** Default y-axis top: a "nice" number ≥ max that keeps fractional steps (ratios, currency). */
export function niceScale(max) {
  return computeChartNiceMax(max, "sales");
}

/** SVG geometry for a single-series line chart. */
export function buildChartGeometry(points, { formatAxis, niceMax = niceScale, width = 640, height = 220 } = {}) {
  const pad = { top: 12, right: 12, bottom: 28, left: 44 };
  const values = points.map((p) => Number(p.value) || 0);
  const top = niceMax(Math.max(...values, 0) || 1);

  const yTickValues = [0, 0.25, 0.5, 0.75, 1].map((t) => top * t);
  pad.left = estimateChartLeftPad(yTickValues.map((v) => formatAxis(v)));

  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const n = points.length;

  const placed = points.map((p, index) => ({
    x: pad.left + (n > 1 ? (index / (n - 1)) * plotW : plotW / 2),
    y: pad.top + plotH - ((Number(p.value) || 0) / top) * plotH,
    value: Number(p.value) || 0,
    date: p.date,
  }));

  const yTicks = yTickValues.map((value, i) => ({ y: pad.top + plotH - (i / 4) * plotH, value }));

  const xLabels = n <= 1
    ? placed.map((p) => ({ x: p.x, label: formatAxisDate(p.date) }))
    : [0, Math.floor(n / 3), Math.floor((n * 2) / 3), n - 1]
        .filter((v, i, arr) => arr.indexOf(v) === i)
        .map((index) => ({ x: pad.left + (index / (n - 1)) * plotW, label: formatAxisDate(points[index].date) }));

  return {
    width,
    height,
    pad,
    plotW,
    plotH,
    points: placed,
    yTicks,
    xLabels,
    line: placed.map((p) => `${p.x},${p.y}`).join(" "),
    niceMax: top,
  };
}
