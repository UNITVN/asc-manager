import { useState, useEffect } from "react";
import {
  fetchAppInfoLocalizations,
  createAppInfoLocalization,
  updateAppInfoLocalization,
} from "../api/index.js";
import { pickSubtitleSource } from "../lib/subtitle.js";

// Per-locale subtitle drafts for the version page. Subtitle lives on the app
// info, so it loads and saves apart from the version localizations.
export function useSubtitles({ appId, versionId, accountId, versionState }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [drafts, setDrafts] = useState({});

  // Drafts belong to one version page.
  useEffect(() => {
    setInfo(null);
    setDrafts({});
    setLoading(true);
  }, [appId, versionId, accountId]);

  // Also refetch when the version changes state (submit, reject, release):
  // the app info state moves with it.
  useEffect(() => {
    let cancelled = false;
    setLoadError(null);

    fetchAppInfoLocalizations(appId, accountId)
      .then((data) => {
        if (!cancelled) setInfo(data);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [appId, versionId, accountId, versionState]);

  const { group, editable } = pickSubtitleSource(info, versionState);
  const find = (locale) => group?.localizations.find((l) => l.locale === locale);
  const stored = (locale) => find(locale)?.subtitle || "";
  const dirtyLocales = Object.keys(drafts).filter((locale) => drafts[locale] !== stored(locale));

  function dropDraft(locale) {
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[locale];
      return next;
    });
  }

  async function save() {
    if (!editable || dirtyLocales.length === 0) return null;
    // Apple requires a name for a new locale, so copy the app's own.
    const name = (find("en-US") || group.localizations[0])?.name;

    const results = await Promise.allSettled(
      dirtyLocales.map(async (locale) => {
        const existing = find(locale);
        const subtitle = drafts[locale];
        if (existing) return updateAppInfoLocalization(appId, existing.id, { accountId, subtitle });
        if (!name) throw new Error("Cannot add subtitle: no app name to copy");
        return createAppInfoLocalization(appId, { accountId, appInfoId: group.appInfoId, locale, name, subtitle });
      })
    );

    const saved = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
    setInfo((prev) => ({
      ...prev,
      pending: {
        ...prev.pending,
        localizations: [
          ...prev.pending.localizations.filter((l) => !saved.some((s) => s.locale === l.locale)),
          ...saved,
        ],
      },
    }));
    saved.forEach((s) => dropDraft(s.locale));

    return results.find((r) => r.status === "rejected")?.reason.message || null;
  }

  return {
    loading,
    loadError,
    editable,
    dirty: dirtyLocales.length > 0,
    valueFor: (locale) => drafts[locale] ?? stored(locale),
    setDraft: (locale, value) => setDrafts((prev) => ({ ...prev, [locale]: value })),
    dropDraft,
    discard: () => setDrafts({}),
    save,
  };
}
