import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("../../server/lib/account-store.js", () => ({
  getAccounts: vi.fn(() => [{ id: "acc-1", name: "Test Account" }]),
}));
vi.mock("../../server/lib/asc-client.js", () => ({ ascFetch: vi.fn() }));
vi.mock("../../server/lib/cache.js", () => {
  const store = new Map();
  return {
    apiCache: {
      get: vi.fn((key) => store.get(key)),
      set: vi.fn((key, val) => store.set(key, val)),
      delete: vi.fn((key) => store.delete(key)),
      deleteByPrefix: vi.fn((prefix) => {
        for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key);
      }),
      _store: store,
    },
  };
});

import appsRouter from "../../server/routes/apps.js";
import { ascFetch } from "../../server/lib/asc-client.js";
import { apiCache } from "../../server/lib/cache.js";

const URL_BASE = "/api/apps/app-1/app-info-localizations";
const info = (id, attributes) => ({ id, type: "appInfos", attributes });
const loc = (id, locale, name, subtitle) => ({
  id, type: "appInfoLocalizations", attributes: { locale, name, subtitle },
});

function mockAsc(infos) {
  ascFetch.mockImplementation(async (_account, path, options) => {
    if (options?.method) return { data: loc("il-1", "en-US", "My App", options.body.data.attributes.subtitle) };
    if (path.startsWith("/v1/apps/app-1/appInfos")) return { data: infos };
    return { data: [loc("il-1", "en-US", "My App", "Fast scans")] };
  });
}

describe("App Info Localizations Routes", () => {
  let app;

  beforeEach(() => {
    vi.clearAllMocks();
    apiCache._store.clear();
    app = express();
    app.use(express.json());
    app.use("/api/apps", appsRouter);
  });

  it("splits app infos into pending and live", async () => {
    mockAsc([
      info("info-live", { appStoreState: "READY_FOR_SALE" }),
      info("info-old", { appStoreState: "REPLACED_WITH_NEW_INFO" }),
      info("info-next", { appStoreState: "PREPARE_FOR_SUBMISSION" }),
    ]);
    const res = await request(app).get(`${URL_BASE}?accountId=acc-1`);

    expect(res.status).toBe(200);
    expect(res.body.live).toMatchObject({ appInfoId: "info-live", state: "READY_FOR_SALE" });
    expect(res.body.pending).toMatchObject({ appInfoId: "info-next", state: "PREPARE_FOR_SUBMISSION" });
    expect(res.body.pending.localizations).toEqual([
      { id: "il-1", locale: "en-US", name: "My App", subtitle: "Fast scans" },
    ]);
  });

  it("reads `state` when appStoreState is absent", async () => {
    mockAsc([info("info-live", { state: "READY_FOR_DISTRIBUTION" })]);
    const res = await request(app).get(`${URL_BASE}?accountId=acc-1`);

    expect(res.body.live).toMatchObject({ appInfoId: "info-live" });
  });

  it("returns pending null when the app only has a live info", async () => {
    mockAsc([info("info-live", { appStoreState: "READY_FOR_SALE" })]);
    const res = await request(app).get(`${URL_BASE}?accountId=acc-1`);

    expect(res.body.pending).toBeNull();
  });

  it("POST creates with the appInfo relationship", async () => {
    mockAsc([]);
    const res = await request(app).post(URL_BASE).send({
      accountId: "acc-1", appInfoId: "info-next", locale: "ja", name: "My App", subtitle: "速いスキャン",
    });

    expect(res.status).toBe(200);
    expect(ascFetch).toHaveBeenCalledWith(expect.anything(), "/v1/appInfoLocalizations", {
      method: "POST",
      body: { data: {
        type: "appInfoLocalizations",
        attributes: { locale: "ja", name: "My App", subtitle: "速いスキャン" },
        relationships: { appInfo: { data: { type: "appInfos", id: "info-next" } } },
      } },
    });
  });

  it.each(["accountId", "appInfoId", "locale", "name"])("POST returns 400 without %s", async (field) => {
    const body = { accountId: "acc-1", appInfoId: "info-next", locale: "ja", name: "My App", subtitle: "x" };
    delete body[field];
    const res = await request(app).post(URL_BASE).send(body);

    expect(res.status).toBe(400);
    expect(ascFetch).not.toHaveBeenCalled();
  });

  it.each([["New", "New"], ["", null]])("PATCH sends only the subtitle (%j)", async (subtitle, sent) => {
    mockAsc([]);
    const res = await request(app).patch(`${URL_BASE}/il-1`).send({ accountId: "acc-1", subtitle });

    expect(res.status).toBe(200);
    expect(ascFetch).toHaveBeenCalledWith(expect.anything(), "/v1/appInfoLocalizations/il-1", {
      method: "PATCH",
      body: { data: { type: "appInfoLocalizations", id: "il-1", attributes: { subtitle: sent } } },
    });
  });

  it("PATCH clears the cached GET", async () => {
    mockAsc([info("info-next", { appStoreState: "PREPARE_FOR_SUBMISSION" })]);
    await request(app).get(`${URL_BASE}?accountId=acc-1`);
    await request(app).patch(`${URL_BASE}/il-1`).send({ accountId: "acc-1", subtitle: "New" });
    await request(app).get(`${URL_BASE}?accountId=acc-1`);

    const infoFetches = ascFetch.mock.calls.filter(([, path]) => path.startsWith("/v1/apps/app-1/appInfos"));
    expect(infoFetches).toHaveLength(2);
  });

  it("surfaces Apple's error as 502", async () => {
    ascFetch.mockRejectedValue(new Error("Subtitle is not editable"));
    const res = await request(app).patch(`${URL_BASE}/il-1`).send({ accountId: "acc-1", subtitle: "New" });

    expect(res.status).toBe(502);
    expect(res.body.error).toBe("Subtitle is not editable");
  });
});
