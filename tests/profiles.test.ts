import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";
import { ConflictError } from "../src/index.js";

const MOCK_PROFILE = {
  id: "prof-1",
  name: "Test Profile",
  status: "active",
  platform: "instagram",
  profile_group_id: "pg-1",
  expires_at: null,
  post_count: 5,
};

const MOCK_POST_SYNC = {
  id: "sync456def",
  profile_id: "prof-1",
  kind: "posts",
  trigger: "backfill",
  status: "running",
  started_at: "2026-08-06T09:15:02.000Z",
  completed_at: null,
  posts_seen: 150,
  posts_imported: 143,
  backfill_from: "2025-01-01T00:00:00.000Z",
  oldest_posted_at: "2025-11-04T18:22:00.000Z",
  error: null,
  created_at: "2026-08-06T09:15:00.000Z",
};

describe("Profiles Resource", () => {
  it("lists profiles", async () => {
    const { client } = createMockClient({
      responseBody: { data: [MOCK_PROFILE] },
    });
    const result = await client.profiles.list();
    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe("prof-1");
    expect(result.data[0].platform).toBe("instagram");
  });

  it("gets a profile by id", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_PROFILE,
    });
    const profile = await client.profiles.get("prof-1");
    expect(profile.name).toBe("Test Profile");
    expect(getRequests()[0].url).toContain("/profiles/prof-1");
  });

  it("gets placements for a profile", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: [{ id: "pl-1", name: "Feed" }] },
    });
    const result = await client.profiles.placements("prof-1");
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Feed");
    expect(getRequests()[0].url).toContain("/profiles/prof-1/placements");
  });

  it("assigns a placement to another group", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        id: "pl-1",
        name: "Feed",
        metadata: {},
        profile_group_id: "pg-2",
      },
    });
    const result = await client.profiles.assignPlacementToGroup("prof-1", {
      placementId: "pl-1",
      targetProfileGroupId: "pg-2",
    });
    expect(result.profile_group_id).toBe("pg-2");
    const request = getRequests()[0];
    expect(request.method).toBe("PATCH");
    expect(request.url).toContain(
      "/profiles/prof-1/assign_placement_to_group",
    );
    expect(request.body).toEqual({
      placement_id: "pl-1",
      target_profile_group_id: "pg-2",
    });
  });

  it("lists ice breakers", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        ice_breakers: [{ question: "What do you do?", payload: "services" }],
      },
    });
    const result = await client.profiles.iceBreakers("prof-1");
    expect(result.ice_breakers).toHaveLength(1);
    expect(result.ice_breakers[0].question).toBe("What do you do?");
    const request = getRequests()[0];
    expect(request.method).toBe("GET");
    expect(request.url).toContain("/profiles/prof-1/ice_breakers");
  });

  it("sets ice breakers", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { success: true },
    });
    const result = await client.profiles.setIceBreakers("prof-1", [
      { question: "What do you do?", payload: "services" },
    ]);
    expect(result.success).toBe(true);
    const request = getRequests()[0];
    expect(request.method).toBe("POST");
    expect(request.url).toContain("/profiles/prof-1/ice_breakers");
    expect(request.body).toEqual({
      ice_breakers: [{ question: "What do you do?", payload: "services" }],
    });
  });

  it("deletes ice breakers", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { success: true },
    });
    const result = await client.profiles.deleteIceBreakers("prof-1");
    expect(result.success).toBe(true);
    const request = getRequests()[0];
    expect(request.method).toBe("DELETE");
    expect(request.url).toContain("/profiles/prof-1/ice_breakers");
  });

  it("deletes a profile", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { success: true },
    });
    const result = await client.profiles.delete("prof-1");
    expect(result.success).toBe(true);
    expect(getRequests()[0].method).toBe("DELETE");
  });

  it("starts a posts backfill", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_POST_SYNC, status: "pending" },
    });
    const sync = await client.profiles.backfillPosts("prof-1", {
      from: "2025-01-01",
    });

    expect(sync.id).toBe("sync456def");
    expect(sync.trigger).toBe("backfill");
    expect(sync.status).toBe("pending");

    const request = getRequests()[0];
    expect(request.method).toBe("POST");
    expect(request.url).toContain("/profiles/prof-1/backfill_posts");
    expect(request.body).toEqual({ from: "2025-01-01" });
  });

  it("passes an idempotency key when starting a backfill", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST_SYNC,
    });
    await client.profiles.backfillPosts(
      "prof-1",
      { from: "2025-01-01" },
      { idempotencyKey: "key-1" },
    );
    expect(getRequests()[0].headers["Idempotency-Key"]).toBe("key-1");
  });

  it("throws ConflictError when a backfill is already running", async () => {
    const { client } = createMockClient({
      responseBody: {
        error: "A posts backfill is already running for this profile",
        profile_sync_id: "sync456def",
      },
      responseStatus: 409,
    });

    try {
      await client.profiles.backfillPosts("prof-1", { from: "2025-01-01" });
      expect.unreachable("expected a ConflictError");
    } catch (error) {
      expect(error).toBeInstanceOf(ConflictError);
      expect((error as ConflictError).response?.profile_sync_id).toBe(
        "sync456def",
      );
    }
  });

  it("lists post syncs with filters", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        total: 1,
        page: 0,
        per_page: 25,
        data: [MOCK_POST_SYNC],
      },
    });
    const result = await client.profiles.postSyncs("prof-1", {
      trigger: "backfill",
      status: "running",
      page: 0,
      perPage: 25,
    });

    expect(result.total).toBe(1);
    expect(result.data[0].posts_imported).toBe(143);
    expect(result.data[0].oldest_posted_at).toBe("2025-11-04T18:22:00.000Z");

    const url = getRequests()[0].url;
    expect(url).toContain("/profiles/prof-1/post_syncs");
    expect(url).toContain("trigger=backfill");
    expect(url).toContain("status=running");
    expect(url).toContain("per_page=25");
  });

  it("gets a single post sync", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_POST_SYNC, status: "completed" },
    });
    const sync = await client.profiles.postSync("prof-1", "sync456def");

    expect(sync.status).toBe("completed");
    expect(getRequests()[0].url).toContain(
      "/profiles/prof-1/post_syncs/sync456def",
    );
  });
});

describe("Profiles Resource — stats, mentions, chat syncs", () => {
  it("fetches daily stats with attribution", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: { profile_id: "p1", records: [{ date: "2026-09-01", impressions: 10, platform_stats: null }], metrics: {} } },
    });
    const result = await client.profiles.dailyStats("p1", { placementId: "pl1", from: "2026-09-01", to: "2026-09-30", attribution: "publish" });
    expect(result.data.records[0].impressions).toBe(10);
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe("/api/profiles/p1/daily_stats");
    expect(url.searchParams.get("attribution")).toBe("publish");
    expect(url.searchParams.get("placement_id")).toBe("pl1");
  });

  it("fetches follower history", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: { records: [] } } });
    await client.profiles.followerHistory("p1", { from: "2026-09-01" });
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe("/api/profiles/p1/follower_history");
    expect(url.searchParams.get("from")).toBe("2026-09-01");
  });

  it("fetches participant status", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { is_verified_user: true, fetched_at: "x" } });
    const result = await client.profiles.participantStatus("p1", "igsid_1");
    expect(result.is_verified_user).toBe(true);
    expect(getRequests()[0].url).toContain("/profiles/p1/participants/igsid_1");
  });

  it("resolves a LinkedIn mention", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { urn: "urn:li:organization:1", type: "organization", name: "Acme", vanity_name: "acme" },
    });
    const result = await client.profiles.resolveMention("p1", "https://www.linkedin.com/company/acme");
    expect(result.urn).toBe("urn:li:organization:1");
    expect(new URL(getRequests()[0].url).searchParams.get("url")).toBe("https://www.linkedin.com/company/acme");
  });

  it("searches Instagram audio", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [{ id: "a1" }] } });
    await client.profiles.instagramAvailableAudio("p1", { audioType: "music", searchQuery: "summer" });
    const url = new URL(getRequests()[0].url);
    expect(url.pathname).toBe("/api/profiles/p1/instagram/available_audio");
    expect(url.searchParams.get("audio_type")).toBe("music");
    expect(url.searchParams.get("search_query")).toBe("summer");
  });

  it("reads and updates a Facebook Page", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { about: "Hi" } });
    await client.profiles.facebookPage("p1", "page_1", { fields: "about,website" });
    await client.profiles.updateFacebookPage("p1", "page_1", { about: "New about" });
    const [read, update] = getRequests();
    expect(new URL(read.url).searchParams.get("page_id")).toBe("page_1");
    expect(new URL(read.url).searchParams.get("fields")).toBe("about,website");
    expect(update.method).toBe("PATCH");
    expect(update.url).toContain("/profiles/p1/facebook/update_page");
    expect(update.body).toEqual({ about: "New about", page_id: "page_1" });
  });

  it("moves a profile to another group", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p1" } });
    await client.profiles.assignToGroup("p1", "pg_2");
    expect(getRequests()[0].method).toBe("PATCH");
    expect(getRequests()[0].url).toContain("/profiles/p1/assign_to_group");
    expect(getRequests()[0].body).toEqual({ target_profile_group_id: "pg_2" });
  });

  it("starts and lists chat backfills", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { id: "cs1", status: "pending", chats_seen: 0, messages_imported: 0 },
    });
    const sync = await client.profiles.backfillChats("p1", { from: "2026-01-01T00:00:00Z" });
    await client.profiles.chatSyncs("p1", { status: "running", perPage: 5 });
    await client.profiles.chatSync("p1", "cs1");
    expect(sync.chats_seen).toBe(0);
    const [start, list, one] = getRequests();
    expect(start.method).toBe("POST");
    expect(start.url).toContain("/profiles/p1/backfill_chats");
    expect(start.body).toEqual({ from: "2026-01-01T00:00:00Z" });
    expect(new URL(list.url).searchParams.get("status")).toBe("running");
    expect(new URL(list.url).searchParams.get("per_page")).toBe("5");
    expect(one.url).toContain("/profiles/p1/chat_syncs/cs1");
  });

  it("lists, accepts and declines Instagram collaboration invites", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        collaboration_invites: [
          { media_id: "1789", media_owner_username: "partner_brand", caption: "Collab", media_url: "https://x" },
        ],
        next_cursor: null,
      },
    });
    const list = await client.profiles.instagramCollaborationInvites("p1", { after: "cur_1" });
    expect(list.collaboration_invites[0].media_id).toBe("1789");
    await client.profiles.acceptInstagramCollaborationInvite("p1", "1789");
    await client.profiles.declineInstagramCollaborationInvite("p1", "1790");
    const [index, accept, decline] = getRequests();
    const url = new URL(index.url);
    expect(url.pathname).toBe("/api/profiles/p1/instagram/collaboration_invites");
    expect(url.searchParams.get("after")).toBe("cur_1");
    expect(accept.method).toBe("POST");
    expect(accept.url).toContain("/profiles/p1/instagram/accept_collaboration_invite");
    expect(accept.body).toEqual({ media_id: "1789" });
    expect(decline.url).toContain("/profiles/p1/instagram/decline_collaboration_invite");
    expect(decline.body).toEqual({ media_id: "1790" });
  });

  it("creates and deletes Pinterest boards", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { id: "1022", name: "Summer Recipes", avatar_url: null, metadata: {} },
    });
    const board = await client.profiles.createPinterestBoard("p1", "Summer Recipes", {
      description: "Light dinners",
      privacy: "PROTECTED",
    });
    expect(board.id).toBe("1022");
    await client.profiles.deletePinterestBoard("p1", "1022");
    const [create, del] = getRequests();
    expect(create.method).toBe("POST");
    expect(create.url).toContain("/profiles/p1/pinterest/create_board");
    expect(create.body).toEqual({ name: "Summer Recipes", description: "Light dinners", privacy: "PROTECTED" });
    expect(del.method).toBe("DELETE");
    const delUrl = new URL(del.url);
    expect(delUrl.pathname).toBe("/api/profiles/p1/pinterest/delete_board");
    expect(delUrl.searchParams.get("board_id")).toBe("1022");
  });

  it("manages YouTube playlists", async () => {
    const playlist = {
      id: "PL1",
      title: "Tutorials",
      description: "",
      privacy_status: "public",
      item_count: 3,
      thumbnail_url: null,
      published_at: "2026-03-14T09:21:00.000Z",
    };
    const { client, getRequests } = createMockClient({
      responseBody: { data: [playlist], next_page_token: null },
    });
    const list = await client.profiles.youtubePlaylists("p1", { pageToken: "tok" });
    expect(list.data[0].id).toBe("PL1");
    await client.profiles.createYouTubePlaylist("p1", "Tutorials", { privacyStatus: "unlisted" });
    await client.profiles.updateYouTubePlaylist("p1", "PL1", { description: "" });
    await client.profiles.deleteYouTubePlaylist("p1", "PL1");
    const [index, create, update, del] = getRequests();
    expect(new URL(index.url).pathname).toBe("/api/profiles/p1/youtube/playlists");
    expect(new URL(index.url).searchParams.get("page_token")).toBe("tok");
    expect(create.method).toBe("POST");
    expect(create.url).toContain("/profiles/p1/youtube/create_playlist");
    expect(create.body).toEqual({ title: "Tutorials", privacy_status: "unlisted" });
    expect(update.method).toBe("PATCH");
    expect(update.url).toContain("/profiles/p1/youtube/update_playlist");
    expect(update.body).toEqual({ playlist_id: "PL1", description: "" });
    expect(del.method).toBe("DELETE");
    expect(new URL(del.url).searchParams.get("playlist_id")).toBe("PL1");
  });

  it("reads Facebook reel collaborators", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        post_id: "post_1",
        collaborators: [{ name: "Partner Page", invite_status: "pending", invitation_link: "https://fb.com/invite" }],
        fetched_at: "2026-11-20T10:00:00Z",
        cached: false,
      },
    });
    const result = await client.profiles.facebookReelCollaborators("p1", "post_1");
    expect(result.collaborators[0].invite_status).toBe("pending");
    const [req] = getRequests();
    expect(req.method).toBe("GET");
    expect(new URL(req.url).pathname).toBe("/api/profiles/p1/facebook/reel_collaborators");
    expect(new URL(req.url).searchParams.get("post_id")).toBe("post_1");
  });

  it("manages Facebook Page bans", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { blocked_users: [{ user_id: "101", name: "Spammer" }], next_cursor: "cur_2" },
    });
    const list = await client.profiles.facebookBlockedUsers("p1", "page_1", { limit: 10, after: "cur_1" });
    expect(list.next_cursor).toBe("cur_2");
    await client.profiles.facebookBlockedUserStatus("p1", "page_1", "101");
    await client.profiles.blockFacebookUsers("p1", "page_1", ["101", "102"]);
    await client.profiles.unblockFacebookUsers("p1", "page_1", ["101"]);
    const [index, status, block, unblock] = getRequests();
    expect(new URL(index.url).pathname).toBe("/api/profiles/p1/facebook/blocked_users");
    expect(Object.fromEntries(new URL(index.url).searchParams)).toEqual({ page_id: "page_1", limit: "10", after: "cur_1" });
    expect(new URL(status.url).pathname).toBe("/api/profiles/p1/facebook/blocked_user_status");
    expect(Object.fromEntries(new URL(status.url).searchParams)).toEqual({ page_id: "page_1", user: "101" });
    expect(block.method).toBe("POST");
    expect(block.url).toContain("/profiles/p1/facebook/block_users");
    expect(block.body).toEqual({ page_id: "page_1", users: ["101", "102"] });
    expect(unblock.method).toBe("POST");
    expect(unblock.url).toContain("/profiles/p1/facebook/unblock_users");
    expect(unblock.body).toEqual({ page_id: "page_1", users: ["101"] });
  });

  it("reads TikTok creator info and trending music", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: [{ commercial_music_id: "m1", commercial_music_name: "Song", genres: ["POP"] }] },
    });
    await client.profiles.tiktokCreatorInfo("p1");
    const music = await client.profiles.tiktokTrendingMusic("p1", { genre: "POP", dateRange: "30DAY", countryCode: "DE" });
    expect(music.data[0].commercial_music_id).toBe("m1");
    const [info, trending] = getRequests();
    expect(info.method).toBe("GET");
    expect(new URL(info.url).pathname).toBe("/api/profiles/p1/tiktok/creator_info");
    expect(new URL(trending.url).pathname).toBe("/api/profiles/p1/tiktok/trending_music");
    expect(Object.fromEntries(new URL(trending.url).searchParams)).toEqual({ genre: "POP", date_range: "30DAY", country_code: "DE" });
  });

  it("limits backfills to placements", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "sync_1" } });
    await client.profiles.backfillPosts("p1", { from: "2026-01-01", placementIds: ["page_1"] });
    await client.profiles.backfillChats("p1", { from: "2026-01-01", placementIds: ["page_1", "page_2"] });
    await client.profiles.backfillPosts("p1", { from: "2026-01-01" });
    const [posts, chats, plain] = getRequests();
    expect(posts.body).toEqual({ from: "2026-01-01", placement_ids: ["page_1"] });
    expect(chats.body).toEqual({ from: "2026-01-01", placement_ids: ["page_1", "page_2"] });
    expect(plain.body).toEqual({ from: "2026-01-01" });
  });
});
