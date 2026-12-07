/** Columns of the acquisition breakdown tables (server rows: key, impressions, pageViews, downloads, conversionRate). */
export const FUNNEL_COLUMNS = [
  { key: "impressions", label: "Impressions", format: "count" },
  { key: "pageViews", label: "Page Views", format: "count" },
  { key: "downloads", label: "Downloads", format: "count" },
  { key: "conversionRate", label: "Conversion Rate", format: "percent" },
];

export const DOWNLOAD_COLUMNS = [{ key: "downloads", label: "Downloads", format: "count" }];

/** One funnel table read from `data.tables[name]`. */
export function funnelTable(title, name, emptyText) {
  return { title, rows: (d) => d.tables?.[name] ?? [], columns: FUNNEL_COLUMNS, sortKey: "downloads", emptyText };
}
