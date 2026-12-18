import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchAnalytics, fetchAnalyticsStatus } from "../api/analytics.js";
import { setVendorNumber } from "../api/index.js";
import AppIcon from "./AppIcon.jsx";
import AnalyticsSidebar from "./AnalyticsSidebar.jsx";
import { ANALYTICS_SECTIONS, normalizeAnalyticsSection, sectionFilterDims } from "../lib/analyticsNav.js";
import FilterBar from "./analytics/FilterBar.jsx";
import useAsync from "./analytics/useAsync.js";
import RangePicker from "./analytics/RangePicker.jsx";
import OverviewSection from "./analytics/OverviewSection.jsx";
import SourcesSection from "./analytics/SourcesSection.jsx";
import ProductPagesSection from "./analytics/ProductPagesSection.jsx";
import InAppEventsSection from "./analytics/InAppEventsSection.jsx";
import CampaignsSection from "./analytics/CampaignsSection.jsx";
import SalesSection from "./analytics/SalesSection.jsx";
import SubscriptionsSection from "./analytics/SubscriptionsSection.jsx";
import RetentionSection from "./analytics/RetentionSection.jsx";
import CohortsSection from "./analytics/CohortsSection.jsx";
import OffersSection from "./analytics/OffersSection.jsx";
import MetricsExplorer from "./analytics/MetricsExplorer.jsx";

const SECTION_COMPONENTS = {
  overview: OverviewSection,
  sources: SourcesSection,
  "product-pages": ProductPagesSection,
  "in-app-events": InAppEventsSection,
  campaigns: CampaignsSection,
  sales: SalesSection,
  subscriptions: SubscriptionsSection,
  retention: RetentionSection,
  cohorts: CohortsSection,
  offers: OffersSection,
  metrics: MetricsExplorer,
};

/** Sections that pick a cohort end date instead of a range. */
const NO_RANGE_PICKER = new Set(["retention", "cohorts"]);

export { normalizeAnalyticsSection };

function VendorForm({ accountId, isAdmin, onSaved }) {
  const [vendorInput, setVendorInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSave() {
    if (!vendorInput.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await setVendorNumber(accountId, vendorInput.trim());
      onSaved();
    } catch (err) {
      setError(err.message || "Failed to save vendor number");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-dark-surface rounded-xl border border-dark-border px-5 py-5 space-y-3 max-w-lg">
      <p className="text-[13px] text-dark-dim m-0">
        This report requires a vendor number for this ASC account.
        {isAdmin
          ? " Add it below to enable Sales & Trends reporting."
          : " Ask an admin to configure the vendor number in Admin (/admin)."}
      </p>
      {isAdmin && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="flex-1 px-3 py-2.5 bg-dark-card border border-dark-border-light rounded-lg text-dark-text outline-none font-mono text-[13px]"
            placeholder="e.g. 81234567"
            value={vendorInput}
            onChange={(e) => setVendorInput(e.target.value)}
          />
          <button
            disabled={!vendorInput.trim() || saving}
            onClick={handleSave}
            className="px-4 py-2.5 rounded-lg text-[12px] font-semibold bg-accent text-white border-none cursor-pointer font-sans disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save vendor number"}
          </button>
        </div>
      )}
      {error && <p className="text-[12px] text-danger m-0">{error}</p>}
    </div>
  );
}

export default function AnalyticsPage({ app, isAdmin, canEdit = false, isMobile, section: sectionProp, onSectionChange }) {
  const section = normalizeAnalyticsSection(sectionProp);
  const [range, setRange] = useState({ days: 30 });
  const [notConfigured, setNotConfigured] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState({});
  // Dates the current section's response resolved the range to (a preset has none until then).
  const [resolvedRange, setResolvedRange] = useState(null);
  useEffect(() => setResolvedRange(null), [section, range, app.id]);
  const supportedDims = useMemo(() => sectionFilterDims(section), [section]);

  // Only dims this section's reports carry are kept (and sent).
  const activeFilters = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([dim, values]) => values?.length && supportedDims.includes(dim))),
    [filters, supportedDims],
  );
  useEffect(() => setFilters((f) => (Object.keys(f).every((d) => supportedDims.includes(d)) ? f : activeFilters)), [supportedDims]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = useAsync(
    () => Promise.resolve().then(() => fetchAnalyticsStatus(app.id, app.accountId)).catch(() => null),
    [app.id, app.accountId],
  );
  const filterOptions = useAsync(
    () => Promise.resolve().then(() => fetchAnalytics("filters", app.id, app.accountId, { range })).catch(() => ({})),
    [app.id, app.accountId, range],
  );

  useEffect(() => setNotConfigured(false), [section, app.id]);

  const markNotConfigured = useCallback(() => setNotConfigured(true), []);
  const handleVendorSaved = useCallback(() => {
    setNotConfigured(false);
    setReloadKey((k) => k + 1);
  }, []);

  const label = ANALYTICS_SECTIONS.find((s) => s.id === section)?.label;
  const Section = SECTION_COMPONENTS[section];

  return (
    <div style={{ animation: "asc-slidein 0.3s ease backwards" }} className="min-h-screen flex flex-col">
      <div className={`sticky top-0 z-10 bg-dark-bg/80 backdrop-blur-lg border-b border-dark-border ${isMobile ? "px-3 py-3" : "px-7 py-3"}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 text-accent text-sm font-medium bg-transparent border-none cursor-pointer font-sans px-0"
          >
            <span className="text-lg leading-none">{"‹"}</span>
            {app.name}
          </button>
          <span className="text-dark-phantom text-sm">/</span>
          <span className="text-sm text-dark-dim font-medium">Analytics</span>
        </div>
      </div>

      <div className={`flex-1 flex ${isMobile ? "flex-col px-3 pt-4 pb-10" : "px-7 pt-5 pb-16"}`}>
        <AnalyticsSidebar
          active={section}
          features={status.data?.features}
          onSelect={(id) => onSectionChange?.(id)}
          isMobile={isMobile}
        />

        <div className={`flex-1 min-w-0 ${isMobile ? "" : "pl-8"}`}>
          {!isMobile && (
            <div className="flex items-center gap-3 mb-5">
              <AppIcon app={app} size={36} />
              <div className="min-w-0">
                <h1 className="text-[15px] font-semibold text-dark-text m-0 leading-tight">{app.name}</h1>
                <p className="text-[11px] text-dark-dim m-0 mt-0.5">App Analytics</p>
              </div>
            </div>
          )}

          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <FilterBar value={activeFilters} options={filterOptions.data ?? {}} supported={supportedDims} onChange={setFilters} />
            {!NO_RANGE_PICKER.has(section) && <RangePicker value={range} resolved={resolvedRange} onChange={setRange} />}
          </div>
          <h2 className="text-[28px] font-bold text-dark-text m-0 mb-5 tracking-tight">{label}</h2>

          {notConfigured ? (
            <VendorForm accountId={app.accountId} isAdmin={isAdmin} onSaved={handleVendorSaved} />
          ) : Section ? (
            <Section
              key={`${section}-${reloadKey}`}
              app={app}
              range={range}
              filters={activeFilters}
              onRangeResolved={setResolvedRange}
              canEdit={canEdit}
              onNotConfigured={markNotConfigured}
              onNavigate={(id) => onSectionChange?.(id)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
