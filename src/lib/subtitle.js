import { RELEASED_STATES } from "../constants/index.js";

const EDITABLE_STATES = new Set([
  "PREPARE_FOR_SUBMISSION",
  "REJECTED",
  "DEVELOPER_REJECTED",
  "METADATA_REJECTED",
  "INVALID_BINARY",
]);

// Which appInfo a version page shows: a released version must never edit the
// subtitle of the next release.
export function pickSubtitleSource(info, versionState) {
  const released = RELEASED_STATES.has(versionState) || versionState === "REPLACED_WITH_NEW_VERSION";
  const group = (released ? info?.live : info?.pending || info?.live) || null;
  const editable =
    !!group &&
    group === info.pending &&
    EDITABLE_STATES.has(versionState) &&
    EDITABLE_STATES.has(group.state);
  return { group, editable };
}
