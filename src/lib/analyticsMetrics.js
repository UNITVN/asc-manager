import { formatCurrency } from "./salesMetrics.js";

/** Relative change vs the previous period; null when it cannot be computed. */
export function percentChange(current, previous) {
  if (current == null || previous == null || previous === 0) return null;
  return (current - previous) / previous;
}

export function formatPercentChange(p) {
  if (p == null || !Number.isFinite(p)) return "—";
  const pct = (p * 100).toFixed(1);
  return p > 0 ? `+${pct}%` : `${pct}%`;
}

function formatCount(value) {
  if (Math.abs(value) >= 10_000) {
    return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
  }
  return Math.round(value).toLocaleString("en-US");
}

export function formatMetric(value, format) {
  if (value == null || !Number.isFinite(value)) return "—";
  if (format === "percent") return `${(value * 100).toFixed(2)}%`;
  if (format === "usd") return formatCurrency(value, "USD");
  return formatCount(value);
}

const m = (key, label, format, description, extra = {}) => ({ key, label, format, description, ...extra });

const IMPRESSIONS = m("impressions", "Impressions", "count", "Times the app's icon was shown on the App Store.");
const PAGE_VIEWS = m("pageViews", "Product Page Views", "count", "Times the app's product page was viewed.");
const CONVERSION = m(
  "conversionRate",
  "Conversion Rate",
  "percent",
  "Total downloads ÷ unique device impressions. Approximation: unique counts summed across segments.",
);
const TOTAL_DOWNLOADS = m("totalDownloads", "Total Downloads", "count", "First-time downloads plus redownloads.");
const PROCEEDS_USD = m("proceedsUsd", "Proceeds", "usd", "Estimated developer proceeds in USD.");
const SESSIONS = m("sessions", "Sessions", "count", "Times the app was used for at least two seconds.");
const CRASHES = m("crashes", "Crashes", "count", "Total app crashes.", { invertDelta: true });
const ACTIVE_PLANS = m("activePlans", "Active Plans", "count", "Active subscriptions, including offers.");

/** Tiles per analytics section, in display order. */
export const SECTION_METRICS = {
  overview: [IMPRESSIONS, PAGE_VIEWS, CONVERSION, TOTAL_DOWNLOADS, PROCEEDS_USD, SESSIONS, CRASHES, ACTIVE_PLANS],
  acquisition: [
    IMPRESSIONS,
    m("uniqueImpressions", "Unique Impressions", "count", "Unique devices the app's icon was shown to."),
    PAGE_VIEWS,
    CONVERSION,
    TOTAL_DOWNLOADS,
    m("firstTime", "First-Time Downloads", "count", "First downloads of the app on a device."),
    m("redownloads", "Redownloads", "count", "Downloads by people who already had the app."),
    m("updates", "Updates", "count", "Updates to a newer version."),
  ],
  sources: [
    IMPRESSIONS,
    PAGE_VIEWS,
    CONVERSION,
    TOTAL_DOWNLOADS,
    m("firstTime", "First-Time Downloads", "count", "First downloads of the app on a device."),
    m("redownloads", "Redownloads", "count", "Downloads by people who already had the app."),
  ],
  "product-pages": [IMPRESSIONS, PAGE_VIEWS, TOTAL_DOWNLOADS, CONVERSION],
  "in-app-events": [IMPRESSIONS, PAGE_VIEWS, TOTAL_DOWNLOADS, CONVERSION],
  campaigns: [IMPRESSIONS, PAGE_VIEWS, TOTAL_DOWNLOADS, CONVERSION],
  sales: [
    m("sales", "Sales", "usd", "Customer price paid, estimated in USD."),
    m("proceeds", "Proceeds", "usd", "Developer proceeds, estimated in USD."),
    m("inAppPurchases", "In-App Purchases", "count", "In-app purchase and subscription purchase units."),
    m("downloads", "Downloads", "count", "First-time downloads (Sales & Trends)."),
    m("redownloads", "Redownloads", "count", "Redownloads (Sales & Trends)."),
    m("updates", "Updates", "count", "Updates (Sales & Trends)."),
  ],
  usage: [
    SESSIONS,
    m("activeDevices", "Active Devices", "count", "Average daily devices with at least one session."),
    m("installs", "Installations", "count", "Times the app was installed."),
    m("deletions", "Deletions", "count", "Times the app was deleted.", { invertDelta: true }),
    CRASHES,
  ],
  subscriptions: [
    ACTIVE_PLANS,
    m("paidPlans", "Paid Plans", "count", "Active subscriptions at standard price."),
    m("offerPlans", "Offer Plans", "count", "Active free trials and introductory offers."),
    m("mrrUsd", "Monthly Recurring Revenue", "usd", "Estimated from active paid plans, normalized to a month."),
    m("planStarts", "Plan Starts", "count", "New and reactivated subscriptions."),
    m("conversionsToPaid", "Conversion to Paid", "count", "Introductory offers that converted to paid."),
    m("churned", "Churned", "count", "Subscriptions that were canceled.", { invertDelta: true }),
  ],
};

export function toSeries(daily, key) {
  return (daily ?? []).map((day) => ({ date: day.date, value: day[key] ?? 0 }));
}

function shiftIso(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The equal-length date window immediately before { from, to }, or null. */
export function previousRangeOf(range) {
  if (!range?.from || !range?.to) return null;
  const span = Math.round((Date.parse(`${range.to}T00:00:00Z`) - Date.parse(`${range.from}T00:00:00Z`)) / 86_400_000) + 1;
  const to = shiftIso(range.from, -1);
  return { from: shiftIso(to, -(span - 1)), to };
}
