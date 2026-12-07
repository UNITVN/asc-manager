import { useCallback, useEffect, useState } from "react";
import { setVendorNumber } from "../api/index.js";
import AppIcon from "./AppIcon.jsx";
import AnalyticsSidebar, { ANALYTICS_SECTIONS } from "./AnalyticsSidebar.jsx";
import PurchaseMetrics from "./PurchaseMetrics.jsx";
import RangePicker from "./analytics/RangePicker.jsx";
import OverviewSection from "./analytics/OverviewSection.jsx";
import AcquisitionSection from "./analytics/AcquisitionSection.jsx";
import SalesSection from "./analytics/SalesSection.jsx";
import UsageSection from "./analytics/UsageSection.jsx";
import SubscriptionsSection from "./analytics/SubscriptionsSection.jsx";

const SECTION_COMPONENTS = {
  overview: OverviewSection,
  acquisition: AcquisitionSection,
  sales: SalesSection,
  usage: UsageSection,
  subscriptions: SubscriptionsSection,
};

/** Section ids this page understands; anything else falls back to Overview. */
export function normalizeAnalyticsSection(section) {
  if (section === "downloads") return "sales"; // the old Downloads tab now lives in Sales
  return ANALYTICS_SECTIONS.some((s) => s.id === section) ? section : "overview";
}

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
        <AnalyticsSidebar active={section} onSelect={(id) => onSectionChange?.(id)} isMobile={isMobile} />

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

          <div className="flex items-start justify-between gap-3 mb-5 flex-wrap">
            <h2 className="text-[28px] font-bold text-dark-text m-0 tracking-tight">{label}</h2>
            {section !== "metrics" && <RangePicker value={range} onChange={setRange} />}
          </div>

          {notConfigured ? (
            <VendorForm accountId={app.accountId} isAdmin={isAdmin} onSaved={handleVendorSaved} />
          ) : section === "metrics" ? (
            <PurchaseMetrics key={reloadKey} app={app} onNotConfigured={markNotConfigured} />
          ) : (
            <Section
              key={`${section}-${reloadKey}`}
              app={app}
              range={range}
              canEdit={canEdit}
              onNotConfigured={markNotConfigured}
              onNavigate={(id) => onSectionChange?.(id)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
