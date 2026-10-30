import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";

const MOCK_CHAT = {
  id: "chat_xyz789",
  profile_id: "prof_abc123",
  platform: "instagram",
  participant_external_id: "igsid_8675309",
  participant_username: "jane_doe",
  participant_name: "Jane Doe",
  participant_avatar_url: "https://storage.postproxy.dev/x.jpg",
  external_conversation_id: null,
  last_inbound_at: "2026-05-31T14:02:00.000Z",
  last_outbound_at: "2026-05-31T15:10:00.000Z",
  last_message_at: "2026-05-31T15:10:00.000Z",
  metadata: { is_verified_user: false, follower_count: 482 },
  created_at: "2026-04-12T08:00:00.000Z",
};

describe("Chats Resource", () => {
  it("lists chats", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { total: 1, page: 0, per_page: 20, data: [MOCK_CHAT] },
    });
    const result = await client.chats.list("prof_abc123", { perPage: 20 });
    expect(result.total).toBe(1);
    expect(result.data).toHaveLength(1);
    const chat = result.data[0];
    expect(chat.id).toBe("chat_xyz789");
    expect(chat.participant_username).toBe("jane_doe");
    expect((chat.metadata as Record<string, unknown>).follower_count).toBe(482);
    expect(getRequests()[0].method).toBe("GET");
    expect(getRequests()[0].url).toContain("/profiles/prof_abc123/chats");
    expect(getRequests()[0].url).toContain("per_page=20");
  });

  it("creates a chat", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_CHAT,
    });
    const chat = await client.chats.create("prof_abc123", "igsid_8675309", {
      participantUsername: "jane_doe",
    });
    expect(chat.id).toBe("chat_xyz789");
    expect(getRequests()[0].method).toBe("POST");
    expect(getRequests()[0].url).toContain("/profiles/prof_abc123/chats");
    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.participant_external_id).toBe("igsid_8675309");
    expect(body.participant_username).toBe("jane_doe");
  });

  it("gets a chat", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_CHAT,
    });
    const chat = await client.chats.get("chat_xyz789");
    expect(chat.id).toBe("chat_xyz789");
    expect(getRequests()[0].method).toBe("GET");
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789");
  });

  it("archives a chat", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_CHAT, archived: true },
    });
    const chat = await client.chats.archive("chat_xyz789");
    expect(chat.archived).toBe(true);
    expect(getRequests()[0].method).toBe("POST");
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789/archive");
  });

  it("unarchives a chat", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_CHAT, archived: false },
    });
    const chat = await client.chats.unarchive("chat_xyz789");
    expect(chat.archived).toBe(false);
    expect(getRequests()[0].method).toBe("DELETE");
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789/archive");
  });
});

describe("Chats Resource — read receipts, typing, WhatsApp", () => {
  it("creates a WhatsApp chat on a placement", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_CHAT });
    await client.chats.create("prof_wa", "15551234567", { placementId: "pn_1" });
    expect(getRequests()[0].body).toEqual({ participant_external_id: "15551234567", placement_id: "pn_1" });
  });

  it("marks a chat read", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_CHAT });
    await client.chats.markRead("chat_xyz789");
    expect(getRequests()[0].method).toBe("POST");
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789/mark_read");
  });

  it("starts and stops typing", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { accepted: true } });
    const started = await client.chats.startTyping("chat_xyz789");
    await client.chats.stopTyping("chat_xyz789");
    expect(started.accepted).toBe(true);
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789/start_typing");
    expect(getRequests()[1].url).toContain("/chats/chat_xyz789/stop_typing");
  });

  it("passes thread control to another app", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_CHAT });
    const chat = await client.chats.passThreadControl("chat_xyz789", "263902037430900", {
      metadata: "escalated to support",
    });
    expect(chat.id).toBe("chat_xyz789");
    expect(getRequests()[0].method).toBe("POST");
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789/pass_thread_control");
    expect(getRequests()[0].body).toEqual({
      target_app_id: "263902037430900",
      metadata: "escalated to support",
    });
  });

  it("takes, releases and requests thread control", async () => {
    const { client, getRequests } = createMockClient({ responseBody: MOCK_CHAT });
    await client.chats.takeThreadControl("chat_xyz789");
    await client.chats.releaseThreadControl("chat_xyz789", { metadata: "done" });
    await client.chats.requestThreadControl("chat_xyz789");
    const [take, release, request] = getRequests();
    expect(take.url).toContain("/chats/chat_xyz789/take_thread_control");
    expect(release.url).toContain("/chats/chat_xyz789/release_thread_control");
    expect(release.body).toEqual({ metadata: "done" });
    expect(request.url).toContain("/chats/chat_xyz789/request_thread_control");
    expect(request.method).toBe("POST");
  });

  it("gets the thread owner", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { app_id: "263902037430900", expires_at: "2026-10-28T12:00:00Z" },
    });
    const owner = await client.chats.threadOwner("chat_xyz789");
    expect(owner.app_id).toBe("263902037430900");
    expect(getRequests()[0].method).toBe("GET");
    expect(getRequests()[0].url).toContain("/chats/chat_xyz789/thread_owner");
  });
});
