import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";

const MOCK_GROUP = {
  id: "pg-1",
  name: "Test Group",
  profiles_count: 3,
};

describe("Profile Groups Resource", () => {
  it("lists profile groups", async () => {
    const { client } = createMockClient({
      responseBody: { data: [MOCK_GROUP] },
    });
    const result = await client.profileGroups.list();
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Test Group");
  });

  it("gets a profile group by id", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_GROUP,
    });
    const group = await client.profileGroups.get("pg-1");
    expect(group.profiles_count).toBe(3);
    expect(getRequests()[0].url).toContain("/profile_groups/pg-1");
  });

  it("creates a profile group", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_GROUP,
    });
    const group = await client.profileGroups.create("Test Group");
    expect(group.name).toBe("Test Group");
    expect(getRequests()[0].body).toEqual({
      profile_group: { name: "Test Group" },
    });
  });

  it("deletes a profile group", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { deleted: true },
    });
    const result = await client.profileGroups.delete("pg-1");
    expect(result.deleted).toBe(true);
    expect(getRequests()[0].method).toBe("DELETE");
  });

  it("initializes a connection", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { url: "https://auth.example.com", success: true },
    });
    const conn = await client.profileGroups.initializeConnection(
      "pg-1",
      "instagram",
      "https://callback.example.com",
    );
    expect(conn.url).toBe("https://auth.example.com");
    expect(conn.success).toBe(true);

    const req = getRequests()[0];
    expect(req.url).toContain("/profile_groups/pg-1/initialize_connection");
    expect(req.body).toEqual({
      platform: "instagram",
      redirect_url: "https://callback.example.com",
    });
  });
});

describe("Profile Groups — onboarding", () => {
  it("passes onboarding and refresh_connection to connectOAuth", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { url: "https://x", success: true } });
    await client.profileGroups.connectOAuth("pg_1", "instagram", "https://app.test/cb", { onboarding: "facebook", refreshConnection: true });
    expect(getRequests()[0].body).toEqual({
      platform: "instagram",
      redirect_url: "https://app.test/cb",
      onboarding: "facebook",
      refresh_connection: true,
    });
  });

  it("connects WhatsApp via initializeConnection", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { url: "https://x", success: true } });
    await client.profileGroups.initializeConnection("pg_1", "whatsapp", "https://app.test/cb", { onboarding: "business_app" });
    expect(getRequests()[0].body).toEqual({ platform: "whatsapp", redirect_url: "https://app.test/cb", onboarding: "business_app" });
  });

  it("prefills WhatsApp business details", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { url: "https://x", success: true } });
    await client.profileGroups.initializeConnection("pg_1", "whatsapp", "https://app.example.com/cb", {
      business: { name: "Acme", email: "hi@acme.test", website: "https://acme.test", country: "US" },
    });
    expect(getRequests()[0].body).toEqual({
      platform: "whatsapp",
      redirect_url: "https://app.example.com/cb",
      business: { name: "Acme", email: "hi@acme.test", website: "https://acme.test", country: "US" },
    });
  });
});
