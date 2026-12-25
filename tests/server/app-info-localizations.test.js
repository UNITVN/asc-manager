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

  // Each route only accepts certain version states.
  const versionRoute = "/api/apps/app-1/versions/ver-1";
  it.each([
    ["creating a version", "READY_FOR_SALE", (a) => request(a).post("/api/apps/app-1/versions").send({ accountId: "acc-1", versionString: "2.0", platform: "IOS" })],
    ["submitting", "DEVELOPER_REJECTED", (a) => request(a).post(`${versionRoute}/submit`).send({ accountId: "acc-1", platform: "IOS" })],
    ["releasing", "PENDING_DEVELOPER_RELEASE", (a) => request(a).post(`${versionRoute}/release`).send({ accountId: "acc-1" })],
    ["rejecting", "PENDING_DEVELOPER_RELEASE", (a) => request(a).post(`${versionRoute}/reject`).send({ accountId: "acc-1" })],
    ["adding a version locale", "X", (a) => request(a).post(`${versionRoute}/localizations`).send({ accountId: "acc-1", locale: "ja" })],
    ["deleting a version locale", "X", (a) => request(a).delete(`${versionRoute}/localizations/loc-1?accountId=acc-1`)],
  ])("%s drops the cached app info", async (_label, appStoreState, act) => {
    apiCache._store.set("apps:app-info-locs:app-1:acc-1", { pending: null, live: null });
    const resource = {
      id: "x",
      attributes: { locale: "ja", appStoreState, platform: "IOS", versionString: "2.0" },
      relationships: { appStoreVersionSubmission: { data: { id: "sub-1" } } },
    };
    ascFetch.mockImplementation(async (_account, path, options) => {
      if (path.includes("reviewSubmissions") || path.includes("reviewSubmissionItems")) return { data: [] };
      if (path.startsWith("/v1/apps/app-1/appStoreVersions")) return { data: [resource] };
      return { data: options?.method === "DELETE" ? null : resource };
    });
    const res = await act(app);

    expect(res.body.error).toBeUndefined();
    expect(apiCache._store.has("apps:app-info-locs:app-1:acc-1")).toBe(false);
  });

  const createBody = { accountId: "acc-1", appInfoId: "info-next", locale: "ja", name: "My App", subtitle: "New" };

  it("POST updates the locale Apple already created", async () => {
    ascFetch.mockImplementation(async (_account, path, options) => {
      if (options?.method === "POST") throw new Error("locale already exists");
      if (options?.method === "PATCH") return { data: loc("il-9", "ja", "My App", "New") };
      return { data: [loc("il-9", "ja", "My App", null)] };
    });
    const res = await request(app).post(URL_BASE).send(createBody);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: "il-9", subtitle: "New" });
    expect(ascFetch).toHaveBeenCalledWith(expect.anything(), "/v1/appInfoLocalizations/il-9", {
      method: "PATCH",
      body: { data: { type: "appInfoLocalizations", id: "il-9", attributes: { subtitle: "New" } } },
    });
  });

  it("POST keeps Apple's error when the locale does not exist", async () => {
    ascFetch.mockImplementation(async (_account, _path, options) => {
      if (options?.method === "POST") throw new Error("Name already taken");
      return { data: [] };
    });
    const res = await request(app).post(URL_BASE).send(createBody);

    expect(res.status).toBe(502);
    expect(res.body.error).toBe("Name already taken");
  });
});
