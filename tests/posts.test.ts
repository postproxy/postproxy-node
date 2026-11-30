import { describe, it, expect } from "vitest";
import { createMockClient } from "./setup.js";

const MOCK_POST = {
  id: "post-1",
  body: "Hello world",
  status: "pending",
  scheduled_at: null,
  created_at: "2025-01-01T00:00:00Z",
  platforms: [],
};

const MOCK_PAGINATED = {
  total: 1,
  page: 0,
  per_page: 10,
  data: [MOCK_POST],
};

describe("Posts Resource", () => {
  it("lists posts with pagination", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_PAGINATED,
    });
    const result = await client.posts.list({ page: 0, perPage: 10 });

    expect(result.total).toBe(1);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe("post-1");

    const url = getRequests()[0].url;
    expect(url).toContain("page=0");
    expect(url).toContain("per_page=10");
  });

  it("lists posts filtered by status", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_PAGINATED,
    });
    await client.posts.list({ status: "draft" });
    expect(getRequests()[0].url).toContain("status=draft");
  });

  it("lists posts filtered by platforms", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_PAGINATED,
    });
    await client.posts.list({ platforms: ["instagram", "tiktok"] });
    expect(getRequests()[0].url).toContain("platforms=instagram%2Ctiktok");
  });

  it("gets a post by id", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    const post = await client.posts.get("post-1");
    expect(post.id).toBe("post-1");
    expect(post.body).toBe("Hello world");
    expect(getRequests()[0].url).toContain("/posts/post-1");
  });

  it("creates a post with JSON payload", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    const post = await client.posts.create("Hello world", ["profile-1"], {
      media: ["https://example.com/image.jpg"],
    });

    expect(post.id).toBe("post-1");
    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.post).toEqual({ body: "Hello world" });
    expect(body.profiles).toEqual(["profile-1"]);
    expect(body.media).toEqual(["https://example.com/image.jpg"]);
  });

  it("creates a post with platform params", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.create("Hello", ["profile-1"], {
      platforms: {
        instagram: { format: "reel", collaborators: ["user1"] },
        tiktok: { privacy_status: "PUBLIC_TO_EVERYONE" },
      },
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.platforms).toEqual({
      instagram: { format: "reel", collaborators: ["user1"] },
      tiktok: { privacy_status: "PUBLIC_TO_EVERYONE" },
    });
  });

  it("creates a twitter poll post", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.create("Which framework?", ["profile-1"], {
      platforms: {
        twitter: {
          format: "poll",
          poll_options: ["Rails", "Django", "Laravel"],
          poll_duration_minutes: 1440,
        },
      },
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.platforms).toEqual({
      twitter: {
        format: "poll",
        poll_options: ["Rails", "Django", "Laravel"],
        poll_duration_minutes: 1440,
      },
    });
  });

  it("creates a scheduled post", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.create("Hello", ["profile-1"], {
      scheduledAt: "2025-12-25T09:00:00Z",
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect((body.post as Record<string, unknown>).scheduled_at).toBe(
      "2025-12-25T09:00:00Z",
    );
  });

  it("creates a draft post", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_POST, status: "draft" },
    });
    await client.posts.create("Hello", ["profile-1"], { draft: true });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect((body.post as Record<string, unknown>).draft).toBe(true);
  });

  it("publishes a draft", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_POST, status: "pending" },
    });
    const post = await client.posts.publishDraft("post-1");
    expect(post.status).toBe("pending");
    expect(getRequests()[0].method).toBe("POST");
    expect(getRequests()[0].url).toContain("/posts/post-1/publish");
  });

  it("fetches stats for post ids", async () => {
    const mockStats = {
      data: {
        "post-1": {
          platforms: [
            {
              profile_id: "prof-1",
              platform: "instagram",
              records: [
                {
                  stats: { impressions: 1200, likes: 85, comments: 12 },
                  raw_stats: { views: 1200, like_count: 85 },
                  recorded_at: "2026-02-20T12:00:00Z",
                },
              ],
            },
          ],
        },
      },
    };
    const { client, getRequests } = createMockClient({
      responseBody: mockStats,
    });
    const result = await client.posts.stats(["post-1"]);

    expect(result.data["post-1"].platforms).toHaveLength(1);
    expect(result.data["post-1"].platforms[0].platform).toBe("instagram");
    expect(result.data["post-1"].platforms[0].records[0].stats.impressions).toBe(1200);
    // raw_stats carries every metric under its original platform name.
    expect(result.data["post-1"].platforms[0].records[0].raw_stats.views).toBe(
      1200,
    );

    const url = getRequests()[0].url;
    expect(url).toContain("/posts/stats");
    expect(url).toContain("post_ids=post-1");
    expect(getRequests()[0].method).toBe("GET");
  });

  it("fetches stats with profile and time filters", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: {} },
    });
    await client.posts.stats(["post-1", "post-2"], {
      profiles: ["instagram", "prof-abc"],
      from: "2026-02-01T00:00:00Z",
      to: "2026-02-24T00:00:00Z",
    });

    const url = getRequests()[0].url;
    expect(url).toContain("post_ids=post-1%2Cpost-2");
    expect(url).toContain("profiles=instagram%2Cprof-abc");
    expect(url).toContain("from=2026-02-01T00%3A00%3A00Z");
    expect(url).toContain("to=2026-02-24T00%3A00%3A00Z");
  });

  it("fetches stats with Date objects for from/to", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: {} },
    });
    const fromDate = new Date("2026-02-01T00:00:00Z");
    const toDate = new Date("2026-02-24T00:00:00Z");
    await client.posts.stats(["post-1"], { from: fromDate, to: toDate });

    const url = getRequests()[0].url;
    expect(url).toContain("from=2026-02-01T00%3A00%3A00.000Z");
    expect(url).toContain("to=2026-02-24T00%3A00%3A00.000Z");
  });

  it("fetches stats for multiple posts", async () => {
    const mockStats = {
      data: {
        "post-1": {
          platforms: [
            {
              profile_id: "prof-1",
              platform: "instagram",
              records: [
                { stats: { impressions: 100 }, recorded_at: "2026-02-20T12:00:00Z" },
              ],
            },
          ],
        },
        "post-2": {
          platforms: [
            {
              profile_id: "prof-2",
              platform: "twitter",
              records: [
                { stats: { impressions: 430, likes: 22 }, recorded_at: "2026-02-20T12:00:00Z" },
              ],
            },
          ],
        },
      },
    };
    const { client } = createMockClient({ responseBody: mockStats });
    const result = await client.posts.stats(["post-1", "post-2"]);

    expect(Object.keys(result.data)).toHaveLength(2);
    expect(result.data["post-2"].platforms[0].platform).toBe("twitter");
  });

  it("creates a post with thread", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        ...MOCK_POST,
        thread: [
          { id: "t-1", body: "Thread reply 1", media: [] },
          { id: "t-2", body: "Thread reply 2", media: [] },
        ],
      },
    });
    const post = await client.posts.create("Hello world", ["profile-1"], {
      thread: [
        { body: "Thread reply 1" },
        { body: "Thread reply 2", media: ["https://example.com/img.jpg"] },
      ],
    });

    expect(post.thread).toHaveLength(2);
    expect(post.thread![0].body).toBe("Thread reply 1");

    const body = getRequests()[0].body as Record<string, unknown>;
    const thread = body.thread as Array<Record<string, unknown>>;
    expect(thread).toHaveLength(2);
    expect(thread[0].body).toBe("Thread reply 1");
    expect(thread[1].media).toEqual(["https://example.com/img.jpg"]);
  });

  it("gets a post with media and thread", async () => {
    const { client } = createMockClient({
      responseBody: {
        ...MOCK_POST,
        status: "media_processing_failed",
        media: [
          { id: "m-1", status: "processed", content_type: "image/jpeg", url: "https://cdn.example.com/img.jpg" },
        ],
        thread: [
          { id: "t-1", body: "Reply", media: [{ id: "m-2", status: "pending", content_type: "video/mp4" }] },
        ],
      },
    });
    const post = await client.posts.get("post-1");
    expect(post.status).toBe("media_processing_failed");
    expect(post.media).toHaveLength(1);
    expect(post.media![0].status).toBe("processed");
    expect(post.thread).toHaveLength(1);
    expect(post.thread![0].body).toBe("Reply");
  });

  it("updates a post body", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...MOCK_POST, body: "Updated" },
    });
    const post = await client.posts.update("post-1", { body: "Updated" });

    expect(post.body).toBe("Updated");
    const req = getRequests()[0];
    expect(req.method).toBe("PATCH");
    expect(req.url).toContain("/posts/post-1");
    const body = req.body as Record<string, unknown>;
    expect(body.post).toEqual({ body: "Updated" });
    expect(body.profiles).toBeUndefined();
    expect(body.media).toBeUndefined();
  });

  it("updates platform params only (no post fields)", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", {
      platforms: { youtube: { privacy_status: "unlisted" } },
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.post).toBeUndefined();
    expect(body.platforms).toEqual({
      youtube: { privacy_status: "unlisted" },
    });
  });

  it("replaces profiles and media on update", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", {
      profiles: ["twitter", "threads"],
      media: ["https://example.com/new.jpg"],
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.profiles).toEqual(["twitter", "threads"]);
    expect(body.media).toEqual(["https://example.com/new.jpg"]);
  });

  it("removes all media on update with empty array", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", { media: [] });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.media).toEqual([]);
  });

  it("replaces thread on update", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", {
      thread: [{ body: "First reply" }, { body: "Second reply" }],
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.thread).toEqual([
      { body: "First reply" },
      { body: "Second reply" },
    ]);
  });

  it("updates scheduled_at with Date object", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", {
      scheduledAt: new Date("2026-06-01T12:00:00Z"),
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect((body.post as Record<string, unknown>).scheduled_at).toBe(
      "2026-06-01T12:00:00.000Z",
    );
  });

  it("toggles draft status on update", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", { draft: false });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect((body.post as Record<string, unknown>).draft).toBe(false);
  });

  it("assigns queue on update", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: MOCK_POST,
    });
    await client.posts.update("post-1", {
      queueId: "queue-1",
      queuePriority: "high",
    });

    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.queue_id).toBe("queue-1");
    expect(body.queue_priority).toBe("high");
  });

  it("deletes a post", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { deleted: true },
    });
    const result = await client.posts.delete("post-1");
    expect(result.deleted).toBe(true);
    expect(getRequests()[0].method).toBe("DELETE");
  });

  it("deletes a post with delete_on_platform=true", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { deleted: true },
    });
    const result = await client.posts.delete("post-1", {
      deleteOnPlatform: true,
    });
    expect(result.deleted).toBe(true);
    const req = getRequests()[0];
    expect(req.method).toBe("DELETE");
    expect(req.url).toContain("delete_on_platform=true");
  });

  it("deletes post from all platforms", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        success: true,
        deleting: [{ post_profile_id: "pp-1", platform: "twitter" }],
      },
    });
    const result = await client.posts.deleteOnPlatform("post-1");
    expect(result.success).toBe(true);
    expect(result.deleting).toHaveLength(1);
    expect(result.deleting[0].platform).toBe("twitter");

    const req = getRequests()[0];
    expect(req.method).toBe("POST");
    expect(req.url).toContain("/posts/post-1/delete_on_platform");
    expect(req.body).toBeNull();
  });

  it("deletes post from platform by network", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { success: true, deleting: [] },
    });
    await client.posts.deleteOnPlatform("post-1", { network: "twitter" });
    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.network).toBe("twitter");
  });

  it("deletes post from platform by profile_id", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { success: true, deleting: [] },
    });
    await client.posts.deleteOnPlatform("post-1", { profileId: "prof-1" });
    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.profile_id).toBe("prof-1");
  });

  it("deletes post from platform by post_profile_id", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { success: true, deleting: [] },
    });
    await client.posts.deleteOnPlatform("post-1", { postProfileId: "pp-1" });
    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body.post_profile_id).toBe("pp-1");
  });
});

describe("Posts Resource — new platform params", () => {
  it("accepts { url } media items", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p" } });
    await client.posts.create("hi", ["prof_1"], { media: ["https://a.test/1.jpg", { url: "https://a.test/2.jpg" }] });
    expect((getRequests()[0].body as Record<string, unknown>).media).toEqual([
      "https://a.test/1.jpg",
      { url: "https://a.test/2.jpg" },
    ]);
  });

  it("sends new platform params in JSON", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p" } });
    const platforms = {
      facebook: { link: "https://acme.test", countries: ["US", "CA"] },
      instagram: { format: "reel" as const, audio_id: "123", audio_volume: 40, video_volume: 80, trial_strategy: "MANUAL" as const, made_with_ai: true },
      linkedin: { format: "poll" as const, organization_id: "1", poll_question: "Tabs or spaces?", poll_options: ["Tabs", "Spaces"], poll_duration_days: 3 as const },
      threads: { topic_tag: "Coffee", alt_text: "A cup" },
      tiktok: { format: "video" as const, upload_as_draft: true, cover_url: "https://a.test/c.jpg" },
      twitter: { alt_text: ["one", "two"] },
    };
    await client.posts.create("hi", ["prof_1"], { platforms });
    expect((getRequests()[0].body as Record<string, unknown>).platforms).toEqual(platforms);
  });
});

describe("Posts Resource — cover_file", () => {
  const localFile = new URL("./setup.ts", import.meta.url).pathname;

  it("uploads a local cover_file as multipart even without mediaFiles", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p" } });
    await client.posts.create("New video", ["tt-profile"], {
      media: ["https://a.test/clip.mp4"],
      platforms: { tiktok: { format: "video", cover_file: localFile } },
    });
    const body = getRequests()[0].body;
    expect(body).toBeInstanceOf(FormData);
    const fd = body as FormData;
    const cover = fd.get("platforms[tiktok][cover_file]");
    expect(cover).toBeInstanceOf(Blob);
    expect((cover as File).name).toBe("setup.ts");
    expect(fd.get("platforms[tiktok][format]")).toBe("video");
    expect(fd.getAll("media[]")).toEqual(["https://a.test/clip.mp4"]);
  });

  it("sends comment_dm as a JSON string in multipart requests", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p" } });
    const commentDm = { keywords: ["guide"], text: "Here you go", delay_seconds: 30 };
    await client.posts.create("New reel", ["ig-profile"], {
      media: ["https://a.test/reel.mp4"],
      platforms: { instagram: { format: "reel", cover_file: localFile, comment_dm: commentDm } },
    });
    const fd = getRequests()[0].body as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(JSON.parse(fd.get("platforms[instagram][comment_dm]") as string)).toEqual(commentDm);
  });

  it("uploads a local cover_file on update", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p" } });
    await client.posts.update("post-1", {
      platforms: { youtube: { cover_file: localFile } },
    });
    const fd = getRequests()[0].body as FormData;
    expect(getRequests()[0].method).toBe("PATCH");
    expect(fd.get("platforms[youtube][cover_file]")).toBeInstanceOf(Blob);
  });

  it("sends a base64 data URL cover_file as JSON", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "p" } });
    const dataUrl = "data:image/png;base64,iVBORw0KGgo=";
    await client.posts.create("Pin", ["pin-profile"], {
      media: ["https://a.test/v.mp4"],
      platforms: { pinterest: { board_id: "b1", cover_file: dataUrl } },
    });
    const body = getRequests()[0].body as Record<string, unknown>;
    expect(body).not.toBeInstanceOf(FormData);
    expect(body.platforms).toEqual({ pinterest: { board_id: "b1", cover_file: dataUrl } });
  });

  it("lists posts with media for one profile", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { total: 0, page: 1, per_page: 10, data: [] } });
    await client.posts.list({ profileId: "prof_1", includeMedia: true });
    const url = new URL(getRequests()[0].url);
    expect(url.searchParams.get("profile_id")).toBe("prof_1");
    expect(url.searchParams.get("include_media")).toBe("true");
  });

  it("updates comment_dm on a published post with platforms only", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { id: "post_1" } });
    await client.posts.update("post_1", {
      platforms: {
        instagram: { comment_dm: { keywords: ["guide"], text: "Here you go", delay_seconds: 30 } },
        facebook: { comment_dm: null },
      },
    });
    const [req] = getRequests();
    expect(req.method).toBe("PATCH");
    expect(req.body).toEqual({
      platforms: {
        instagram: { comment_dm: { keywords: ["guide"], text: "Here you go", delay_seconds: 30 } },
        facebook: { comment_dm: null },
      },
    });
  });
});
