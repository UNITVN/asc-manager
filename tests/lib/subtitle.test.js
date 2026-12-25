import { describe, it, expect } from "vitest";
import { pickSubtitleSource } from "../../src/lib/subtitle.js";

const info = (pendingState) => ({
  pending: { appInfoId: "next", state: pendingState, localizations: [] },
  live: { appInfoId: "live", state: "READY_FOR_SALE", localizations: [] },
});

describe("pickSubtitleSource", () => {
  it.each([
    ["PREPARE_FOR_SUBMISSION", "PREPARE_FOR_SUBMISSION", "next", true],
    ["REJECTED", "REJECTED", "next", true],
    ["METADATA_REJECTED", "DEVELOPER_REJECTED", "next", true],
    ["WAITING_FOR_REVIEW", "WAITING_FOR_REVIEW", "next", false],
    ["READY_FOR_SALE", "PREPARE_FOR_SUBMISSION", "live", false],
    ["REPLACED_WITH_NEW_VERSION", "PREPARE_FOR_SUBMISSION", "live", false],
    ["DEVELOPER_REMOVED_FROM_SALE", "PREPARE_FOR_SUBMISSION", "live", false],
  ])("version %s with pending %s uses %s", (versionState, pendingState, appInfoId, editable) => {
    const result = pickSubtitleSource(info(pendingState), versionState);

    expect(result.group.appInfoId).toBe(appInfoId);
    expect(result.editable).toBe(editable);
  });

  it("falls back to live, read-only, without a pending info", () => {
    const data = { ...info("X"), pending: null };

    expect(pickSubtitleSource(data, "PREPARE_FOR_SUBMISSION")).toEqual({ group: data.live, editable: false });
  });

  it("returns no group before data arrives", () => {
    expect(pickSubtitleSource(null, "PREPARE_FOR_SUBMISSION")).toEqual({ group: null, editable: false });
  });
});
