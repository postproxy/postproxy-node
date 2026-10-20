import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";

const MOCK_PLACEMENT = {
  id: "pl_1",
  platform: "facebook",
  external_id: "1234567890",
  name: "Acme Page",
  avatar_url: null,
  status: "active",
  active_profile: { id: "prof_1", name: "Jane", connected: true },
  linked_profiles: [{ id: "prof_2", name: "John", connected: true }],
};

describe("Placements Resource", () => {
  it("lists placements", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { total: 1, page: 1, per_page: 25, data: [MOCK_PLACEMENT] },
    });
    const result = await client.placements.list({ page: 2, perPage: 10 });
    expect(result.data[0].active_profile.id).toBe("prof_1");
    expect(getRequests()[0].method).toBe("GET");
    expect(getRequests()[0].url).toContain("/api/placements?");
    expect(getRequests()[0].url).toContain("page=2");
    expect(getRequests()[0].url).toContain("per_page=10");
  });

  it("sets the active profile", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_PLACEMENT });
    await client.placements.setActiveProfile("pl_1", "prof_2");
    expect(getRequests()[0].method).toBe("PATCH");
    expect(getRequests()[0].url).toContain("/placements/pl_1/set_active_profile");
    expect(getRequests()[0].body).toEqual({ profile_id: "prof_2" });
  });
});

describe("API Keys Resource", () => {
  it("lists api keys", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: [{ id: "k1", name: "CI", profile_group_id: "pg_1", sandbox: false, created_at: "2026-09-09T00:00:00Z" }] },
    });
    const result = await client.apiKeys.list();
    expect(result.data[0].name).toBe("CI");
    expect(getRequests()[0].url).toContain("/api/api_keys");
  });

  it("creates an api key", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { id: "k1", name: "CI", profile_group_id: "pg_1", sandbox: false, token: "secret", created_at: "2026-09-09T00:00:00Z" },
    });
    const key = await client.apiKeys.create("CI", "pg_1", { idempotencyKey: "idem" });
    expect(key.token).toBe("secret");
    expect(getRequests()[0].method).toBe("POST");
    expect(getRequests()[0].body).toEqual({ name: "CI", profile_group_id: "pg_1" });
    expect(getRequests()[0].headers["Idempotency-Key"]).toBe("idem");
  });

  it("deletes an api key", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { deleted: true } });
    const result = await client.apiKeys.delete("k1");
    expect(result.deleted).toBe(true);
    expect(getRequests()[0].method).toBe("DELETE");
    expect(getRequests()[0].url).toContain("/api_keys/k1");
  });
});
