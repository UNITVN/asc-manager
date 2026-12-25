import { describe, it, expect, vi } from "vitest";
import {
  fetchAppInfoLocalizations,
  createAppInfoLocalization,
  updateAppInfoLocalization,
} from "../../src/api/index.js";

const ok = (body) => vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(body) });
const fail = () => vi.fn().mockResolvedValue({ ok: false, status: 502, json: () => Promise.resolve({ error: "Nope" }) });
const jsonRequest = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

describe("App Info Localization API functions", () => {
  it("fetches by app and account", async () => {
    global.fetch = ok({ pending: null, live: null });

    expect(await fetchAppInfoLocalizations("app-1", "acc-1")).toEqual({ pending: null, live: null });
    expect(global.fetch).toHaveBeenCalledWith("/api/apps/app-1/app-info-localizations?accountId=acc-1", undefined);
  });

  it("creates with POST", async () => {
    global.fetch = ok({ id: "il-2" });
    const body = { accountId: "acc-1", appInfoId: "next", locale: "ja", name: "My App", subtitle: "s" };

    await createAppInfoLocalization("app-1", body);

    expect(global.fetch).toHaveBeenCalledWith("/api/apps/app-1/app-info-localizations", jsonRequest("POST", body));
  });

  it("updates with PATCH", async () => {
    global.fetch = ok({ id: "il-1" });
    const body = { accountId: "acc-1", subtitle: "s" };

    await updateAppInfoLocalization("app-1", "il-1", body);

    expect(global.fetch).toHaveBeenCalledWith("/api/apps/app-1/app-info-localizations/il-1", jsonRequest("PATCH", body));
  });

  it.each([
    () => fetchAppInfoLocalizations("app-1", "acc-1"),
    () => createAppInfoLocalization("app-1", {}),
    () => updateAppInfoLocalization("app-1", "il-1", {}),
  ])("throws the server's error", async (call) => {
    global.fetch = fail();

    await expect(call()).rejects.toThrow("Nope");
  });
});
