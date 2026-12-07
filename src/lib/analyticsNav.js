/** App Store Connect Analytics navigation: top-level items and collapsible groups, in ASC order. */
export const ANALYTICS_NAV = [
  { id: "overview", label: "Overview", icon: "grid" },
  {
    group: "acquisition",
    label: "Acquisition",
    icon: "person",
    items: [
      { id: "sources", label: "Sources" },
      { id: "product-pages", label: "Product Pages" },
      { id: "in-app-events", label: "In-App Events", feature: "inAppEvents" },
      { id: "campaigns", label: "Campaigns" },
    ],
  },
  {
    group: "monetization",
    label: "Monetization",
    icon: "card",
    items: [
      { id: "sales", label: "Sales" },
      { id: "subscriptions", label: "Subscriptions" },
      { id: "cohorts", label: "Cohorts" },
      { id: "offers", label: "Offers" },
    ],
  },
  { id: "retention", label: "Retention", icon: "pulse" },
  { id: "metrics", label: "Metrics", icon: "chart" },
];

/** Every section as a flat list of { id, label, feature? }. */
export const ANALYTICS_SECTIONS = ANALYTICS_NAV.flatMap((n) => n.items ?? [n]).map(({ id, label, feature }) =>
  feature ? { id, label, feature } : { id, label },
);

export const ANALYTICS_SECTION_IDS = ANALYTICS_SECTIONS.map((s) => s.id);

export function sectionLabel(id) {
  return ANALYTICS_SECTIONS.find((s) => s.id === id)?.label ?? "";
}

/** Old section ids from earlier versions of this page. */
const LEGACY = { acquisition: "sources", usage: "metrics", downloads: "sales" };

/** Section ids this page understands; anything else falls back to Overview. */
export function normalizeAnalyticsSection(section) {
  if (LEGACY[section]) return LEGACY[section];
  return ANALYTICS_SECTION_IDS.includes(section) ? section : "overview";
}

/** Filter dimensions, in menu order, with their labels. */
export const FILTER_DIM_LABELS = {
  territory: "Territory",
  device: "Device",
  platformVersion: "Platform Version",
  appVersion: "App Version",
  sourceType: "Source Type",
  pageType: "Page Type",
};

const ALL_DIMS = Object.keys(FILTER_DIM_LABELS);
const DETAILED_DIMS = ["territory", "pageType", "sourceType"];

/** Dims each section's reports carry (see server FACT_KINDS / Sales & Trends columns). */
const SECTION_FILTER_DIMS = {
  overview: ALL_DIMS,
  metrics: ALL_DIMS,
  sources: ["territory", "device", "platformVersion", "sourceType", "pageType"],
  "product-pages": DETAILED_DIMS,
  "in-app-events": DETAILED_DIMS,
  campaigns: DETAILED_DIMS,
  retention: ["appVersion", "device", "platformVersion", "territory", "sourceType"],
  cohorts: ["territory", "device", "sourceType"],
  sales: ["territory", "device"],
  subscriptions: ["territory"],
  offers: ["territory"],
};

export function sectionFilterDims(section) {
  return SECTION_FILTER_DIMS[section] ?? [];
}
