/** Shown above analytics-backed sections until Apple's reports exist. Renders nothing when ready. */
export default function AnalyticsSetupBanner({ state, canEnable = false, onEnable, enabling = false, error }) {
  let body = null;
  if (error?.code === "ANALYTICS_ACCESS_DENIED") {
    body = <p className="text-[13px] text-warning m-0">The API key for this account needs the Admin role to access App Analytics.</p>;
  } else if (state === "not_requested") {
    body = (
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[13px] text-dark-dim m-0">
          App Analytics reports are not enabled for this app.
          {!canEnable && " Ask an editor or admin to enable them."}
        </p>
        {canEnable && (
          <button
            type="button"
            onClick={onEnable}
            disabled={enabling}
            className="px-4 py-2 rounded-lg text-[12px] font-semibold bg-accent text-white border-none cursor-pointer font-sans disabled:opacity-40"
          >
            {enabling ? "Enabling…" : "Enable App Analytics"}
          </button>
        )}
      </div>
    );
  } else if (state === "stopped") {
    body = (
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[13px] text-dark-dim m-0">
          Apple stopped daily App Analytics reports for this app after a period without downloads.
          {!canEnable && " Ask an editor or admin to re-enable them."}
        </p>
        {canEnable && (
          <button
            type="button"
            onClick={onEnable}
            disabled={enabling}
            className="px-4 py-2 rounded-lg text-[12px] font-semibold bg-accent text-white border-none cursor-pointer font-sans disabled:opacity-40"
          >
            {enabling ? "Enabling…" : "Re-enable App Analytics"}
          </button>
        )}
      </div>
    );
  } else if (state === "pending") {
    body = <p className="text-[13px] text-dark-dim m-0">Apple is preparing reports (usually 1–2 days). Check back later.</p>;
  } else if (error) {
    body = <p className="text-[13px] text-danger m-0">{error.message || "Failed to load App Analytics"}</p>;
  }
  if (!body) return null;
  return <div className="bg-dark-surface rounded-xl border border-dark-border px-5 py-4">{body}</div>;
}
