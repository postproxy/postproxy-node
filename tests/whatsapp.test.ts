import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";

const BASE = "/api/profiles/prof_wa/whatsapp";

const MOCK_TEMPLATE = {
  id: "tpl_1",
  external_id: "998877",
  profile_id: "prof_wa",
  name: "order_update",
  language: "en_US",
  category: "UTILITY",
  status: "APPROVED",
  parameter_format: "POSITIONAL",
  components: [{ type: "BODY", text: "Order {{1}} shipped" }],
  variable_count: 1,
  created_at: "2026-09-28T00:00:00Z",
  updated_at: "2026-09-28T00:00:00Z",
};

describe("WhatsApp Templates Resource", () => {
  it("lists templates with filters", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [MOCK_TEMPLATE] } });
    const result = await client.whatsappTemplates.list("prof_wa", { status: "APPROVED", refresh: true });
    expect(result.data[0].name).toBe("order_update");
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe("/api/profiles/prof_wa/templates");
    expect(url.searchParams.get("status")).toBe("APPROVED");
    expect(url.searchParams.get("refresh")).toBe("true");
  });

  it("gets a template by name and language", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_TEMPLATE });
    await client.whatsappTemplates.get("prof_wa", "order update", { language: "en_US" });
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe("/api/profiles/prof_wa/templates/order%20update");
    expect(url.searchParams.get("language")).toBe("en_US");
  });

  it("creates, updates and deletes a template", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_TEMPLATE });
    await client.whatsappTemplates.create("prof_wa", {
      name: "order_update",
      category: "UTILITY",
      language: "en_US",
      components: [{ type: "BODY", text: "Order {{1}} shipped" }],
    });
    await client.whatsappTemplates.update("prof_wa", "tpl_1", { message_send_ttl_seconds: 3600 });
    await client.whatsappTemplates.delete("prof_wa", "order_update");
    const [create, update, del] = getRequests();
    expect(create.method).toBe("POST");
    expect((create.body as Record<string, unknown>).category).toBe("UTILITY");
    expect(update.method).toBe("PATCH");
    expect(update.url).toContain("/templates/tpl_1");
    expect(update.body).toEqual({ message_send_ttl_seconds: 3600 });
    expect(del.method).toBe("DELETE");
    expect(new URL(del.url).searchParams.has("language")).toBe(false);
  });

  it("reads the template library", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [] } });
    await client.whatsappTemplates.library("prof_wa", { name: "delivery" });
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe("/api/profiles/prof_wa/templates/library");
    expect(url.searchParams.get("name")).toBe("delivery");
  });
});

describe("WhatsApp Resource", () => {
  it("passes phone_number_id as a query param on reads", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { verified_name: "Acme" } });
    await client.whatsapp.numberInfo("prof_wa", "pn_1");
    await client.whatsapp.blockedUsers("prof_wa", "pn_1", { limit: 10 });
    const [info, blocked] = getRequests().map((r) => new URL(r.url));
    expect(info.pathname).toBe(`${BASE}/number_info`);
    expect(info.searchParams.get("phone_number_id")).toBe("pn_1");
    expect(blocked.searchParams.get("limit")).toBe("10");
    expect(blocked.searchParams.has("after")).toBe(false);
  });

  it("sends writes as JSON bodies", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { success: true } });
    await client.whatsapp.registerPhoneNumber("prof_wa", "pn_1", "123456");
    await client.whatsapp.requestVerificationCode("prof_wa", "pn_1", { method: "SMS", language: "en" });
    await client.whatsapp.verifyPhoneNumber("prof_wa", "pn_1", "000111");
    await client.whatsapp.updateBusinessProfile("prof_wa", "pn_1", { about: "Hi", websites: ["https://acme.test"] });
    await client.whatsapp.updateBusinessProfilePhoto("prof_wa", "pn_1", { url: "https://img.test/a.png" });
    await client.whatsapp.requestDisplayNameChange("prof_wa", "pn_1", "Acme Co");
    await client.whatsapp.setUsername("prof_wa", "pn_1", "acme", { transferAction: "force_transfer" });
    await client.whatsapp.blockUsers("prof_wa", "pn_1", ["15551234567"]);
    const reqs = getRequests();
    expect(reqs.map((r) => r.method)).toEqual(["POST", "POST", "POST", "PATCH", "POST", "POST", "PUT", "POST"]);
    expect(reqs[0].body).toEqual({ phone_number_id: "pn_1", pin: "123456" });
    expect(reqs[1].body).toEqual({ phone_number_id: "pn_1", method: "SMS", language: "en" });
    expect(reqs[3].body).toEqual({ phone_number_id: "pn_1", about: "Hi", websites: ["https://acme.test"] });
    expect(reqs[4].body).toEqual({ phone_number_id: "pn_1", url: "https://img.test/a.png" });
    expect(reqs[5].body).toEqual({ phone_number_id: "pn_1", display_name: "Acme Co" });
    expect(reqs[6].body).toEqual({ phone_number_id: "pn_1", username: "acme", transfer_action: "force_transfer" });
    expect(reqs[7].body).toEqual({ phone_number_id: "pn_1", users: ["15551234567"] });
  });

  it("deletes the username via query params", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { success: true } });
    await client.whatsapp.deleteUsername("prof_wa", "pn_1");
    const req = getRequests()[0];
    expect(req.method).toBe("DELETE");
    expect(req.body).toBeNull();
    expect(new URL(req.url).searchParams.get("phone_number_id")).toBe("pn_1");
  });

  it("manages groups", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });
    await client.whatsapp.createGroup("prof_wa", "pn_1", "Customers", { joinApprovalMode: "approval_required" });
    await client.whatsapp.group("prof_wa", "pn_1", "g_1");
    await client.whatsapp.updateGroup("prof_wa", "pn_1", "g_1", { subject: "VIPs" });
    await client.whatsapp.addGroupParticipants("prof_wa", "pn_1", "g_1", ["15551234567"]);
    await client.whatsapp.createGroupInviteLink("prof_wa", "pn_1", "g_1");
    await client.whatsapp.approveGroupJoinRequests("prof_wa", "pn_1", "g_1", ["15557654321"]);
    await client.whatsapp.deleteGroup("prof_wa", "pn_1", "g_1");
    const reqs = getRequests();
    expect(reqs[0].body).toEqual({ phone_number_id: "pn_1", subject: "Customers", join_approval_mode: "approval_required" });
    expect(new URL(reqs[1].url).searchParams.get("group_id")).toBe("g_1");
    expect(reqs[2].body).toEqual({ phone_number_id: "pn_1", group_id: "g_1", subject: "VIPs" });
    expect(reqs[3].url).toContain(`${BASE}/add_group_participants`);
    expect(reqs[3].body).toEqual({ phone_number_id: "pn_1", group_id: "g_1", phone_numbers: ["15551234567"] });
    expect(reqs[4].url).toContain("/create_group_invite_link");
    expect(reqs[5].url).toContain("/approve_group_join_requests");
    expect(reqs[6].method).toBe("DELETE");
    expect(new URL(reqs[6].url).searchParams.get("group_id")).toBe("g_1");
  });

  it("sends conversion events without a phone number id", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { events_received: 1 } });
    await client.whatsapp.dataset("prof_wa");
    await client.whatsapp.sendConversionEvent("prof_wa", {
      event_name: "Purchase",
      event_id: "order-42",
      chat_id: "chat_1",
      currency: "USD",
      value: 19.99,
    });
    const [dataset, event] = getRequests();
    expect(new URL(dataset.url).searchParams.has("phone_number_id")).toBe(false);
    expect(event.url).toContain(`${BASE}/send_conversion_event`);
    expect(event.body).toEqual({ event_name: "Purchase", event_id: "order-42", chat_id: "chat_1", currency: "USD", value: 19.99 });
  });
});
