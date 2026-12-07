async function request(url, init) {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.error || `Analytics request failed: ${res.status}`);
    error.code = body.code;
    error.status = res.status;
    throw error;
  }
  return res.json();
}

function rangeParams(accountId, { days, from, to } = {}) {
  const params = new URLSearchParams({ accountId });
  if (from && to) {
    params.set("from", from);
    params.set("to", to);
  } else if (days) {
    params.set("days", String(days));
  }
  return params;
}

export function fetchAnalyticsStatus(appId, accountId) {
  return request(`/api/apps/${appId}/analytics/status?${new URLSearchParams({ accountId })}`);
}

export function enableAnalytics(appId, accountId) {
  return request(`/api/apps/${appId}/analytics/enable?${new URLSearchParams({ accountId })}`, { method: "POST" });
}

/**
 * GET /api/apps/:appId/analytics/:path. `filters` ({ dim: [values] }) is sent as JSON when any dim
 * has values; `end`, `metric` and `groupBy` pass through when set.
 */
export function fetchAnalytics(path, appId, accountId, { range, filters, end, metric, groupBy } = {}) {
  const params = rangeParams(accountId, range);
  const active = Object.fromEntries(Object.entries(filters ?? {}).filter(([, values]) => values?.length));
  if (Object.keys(active).length) params.set("filters", JSON.stringify(active));
  if (end) params.set("end", end);
  if (metric) params.set("metric", metric);
  if (groupBy) params.set("groupBy", groupBy);
  return request(`/api/apps/${appId}/analytics/${path}?${params}`);
}

/** A range-based section; `filters` is optional. */
export function fetchAnalyticsSection(section, appId, accountId, range, filters) {
  if (filters && Object.values(filters).some((v) => v?.length)) {
    return fetchAnalytics(section, appId, accountId, { range, filters });
  }
  return request(`/api/apps/${appId}/analytics/${section}?${rangeParams(accountId, range)}`);
}
