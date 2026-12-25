import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import VersionDetailPage from "../../src/components/VersionDetailPage.jsx";

const APP = { id: "app-1", accountId: "acc-1", name: "My App" };
const BUILD = { id: "b1", version: "42", processingState: "VALID", complianceState: "VALID" };
const LOC = { id: "loc-1", locale: "en-US", description: "Desc", whatsNew: "", keywords: "k", promotionalText: "Promo", supportUrl: "", marketingUrl: "" };
const SET = { id: "set-1", displayType: "APP_IPHONE_67", screenshots: [{ id: "sc-1", fileName: "home.png", assetDeliveryState: { state: "COMPLETE" }, imageAsset: { templateUrl: "https://img/{w}x{h}.{f}" } }] };

let requests;

function stubFetch(appStoreState) {
  requests = [];
  global.fetch = vi.fn(async (url, options) => {
    requests.push({ url, options });
    const path = url.split("?")[0];
    let body = [];
    if (options?.method === "PATCH") body = { ...LOC, ...JSON.parse(options.body) };
    else if (path.endsWith("/versions/ver-1")) body = { id: "ver-1", versionString: "2.0", platform: "IOS", appStoreState };
    else if (path.endsWith("/versions/ver-1/build")) body = { build: BUILD };
    else if (path.endsWith("/localizations/loc-1/screenshot-sets")) body = [SET];
    else if (path.endsWith("/app-info-localizations")) body = { pending: null, live: null };
    else if (path.endsWith("/versions/ver-1/localizations")) body = [LOC];
    return { ok: true, json: async () => body };
  });
}

function renderPage(appStoreState) {
  stubFetch(appStoreState);
  render(<VersionDetailPage app={APP} version={{ id: "ver-1", versionString: "2.0", platform: "IOS", appStoreState }} accounts={[]} isMobile={false} />);
}

const button = (name) => screen.queryByRole("button", { name });

describe("VersionDetailPage on a released version", () => {
  let user;
  beforeEach(() => { user = userEvent.setup(); });

  it("shows screenshots open and without edit controls", async () => {
    renderPage("READY_FOR_SALE");

    const image = await screen.findByAltText("home.png");
    expect(image.parentElement).not.toHaveAttribute("draggable", "true");
    expect(button("Delete All")).toBeNull();
    expect(screen.queryByText("Add Display Type")).toBeNull();
    expect(button("+")).toBeNull();
    expect(button("✕")).toBeNull();
  });

  it("shows the build but cannot change it", async () => {
    renderPage("READY_FOR_SALE");

    expect(await screen.findByText("Build 42")).toBeInTheDocument();
    expect(button("Change")).toBeNull();
    expect(button("Edit")).toBeNull();
  });

  it("locks metadata except promotional text, and sends only that", async () => {
    renderPage("READY_FOR_SALE");

    const promo = await screen.findByDisplayValue("Promo");
    expect(screen.getByDisplayValue("Desc")).toHaveAttribute("readonly");
    expect(promo).not.toHaveAttribute("readonly");
    expect(screen.queryByRole("option", { name: "Add Locale..." })).toBeNull();
    expect(button("Delete Locale")).toBeNull();

    await user.type(promo, "!");
    await user.click(button("Save"));

    await waitFor(() => expect(requests.some((r) => r.options?.method === "PATCH")).toBe(true));
    const patch = requests.find((r) => r.options?.method === "PATCH");
    expect(JSON.parse(patch.options.body)).toEqual({ accountId: "acc-1", promotionalText: "Promo!" });
  });

  it("locks everything on a removed version", async () => {
    renderPage("REMOVED_FROM_SALE");

    expect(await screen.findByDisplayValue("Promo")).toHaveAttribute("readonly");
    expect(button("Save")).toBeNull();
  });

  it("keeps an unreleased version editable", async () => {
    renderPage("PREPARE_FOR_SUBMISSION");

    expect(await screen.findByDisplayValue("Desc")).not.toHaveAttribute("readonly");
    expect(await screen.findByText("Build 42")).toBeInTheDocument();
    expect(button("Change")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: /Previews & Screenshots/ }));
    expect(await screen.findByRole("button", { name: "Delete All" })).toBeInTheDocument();
  });
});
