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

/** section: "overview" | "acquisition" | "usage" | "subscriptions" */
export function fetchAnalyticsSection(section, appId, accountId, range) {
  return request(`/api/apps/${appId}/analytics/${section}?${rangeParams(accountId, range)}`);
}
