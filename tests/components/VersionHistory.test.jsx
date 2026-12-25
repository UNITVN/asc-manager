import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import VersionHistory from "../../src/components/VersionHistory.jsx";
import { fetchVersions } from "../../src/api/index.js";

vi.mock("../../src/api/index.js", () => ({ fetchVersions: vi.fn(), createVersion: vi.fn() }));

const v = (id, versionString, platform, appStoreState, createdDate) => ({ id, versionString, platform, appStoreState, createdDate });

describe("VersionHistory released versions", () => {
  it("opens the newest version of each platform, not older releases", async () => {
    // Deliberately unordered: "newest" comes from createdDate.
    fetchVersions.mockResolvedValue([
      v("old", "1.0", "IOS", "READY_FOR_SALE", "2026-01-01"),
      v("new", "2.0", "IOS", "READY_FOR_SALE", "2026-06-01"),
      v("mac", "1.5", "MAC_OS", "READY_FOR_SALE", "2026-03-01"),
    ]);
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<VersionHistory appId="a" accountId="acc" onSelectVersion={onSelect} />);

    for (const label of ["Version 1.0", "Version 2.0", "Version 1.5"]) await user.click(await screen.findByText(label));

    expect(onSelect.mock.calls.map(([x]) => x.id)).toEqual(["new", "mac"]);
  });
});
