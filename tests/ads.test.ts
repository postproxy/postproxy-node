import { describe, expect, it } from "vitest";
import { createMockClient } from "./setup.js";

const ad = {
  id: "ad_1",
  kind: "ad",
  platform: "meta_ads",
  platform_id: "120001",
  profile_id: "prof_1",
  ad_account_id: "acc_1",
  platform_ad_account_id: "act_1",
  campaign_id: "camp_1",
  platform_campaign_id: "120002",
  campaign_name: "Spring",
  ad_set_id: "set_1",
  platform_ad_set_id: "120003",
  ad_set_name: "US 25-45",
  name: "Spring sale",
  status: "active",
  platform_status: "ACTIVE",
  configured_status: "ACTIVE",
  source: "postproxy",
  post_id: null,
  post_profile_id: null,
  platform_post_id: null,
  metrics: { spend: 12.5, impressions: 1000 },
  created_at: "2026-11-20T10:00:00Z",
  platform_created_at: "2026-11-20T10:00:00Z",
  updated_at: "2026-11-20T10:00:00Z",
  synced_at: "2026-11-20T10:05:00Z",
};

const paginated = { total: 1, page: 1, per_page: 25, data: [ad] };

const urlOf = (req: { url: string }) => new URL(req.url);
const queryOf = (req: { url: string }) =>
  Object.fromEntries(urlOf(req).searchParams.entries());

describe("AdsResource", () => {
  it("lists ads with filters", async () => {
    const { client, getRequests } = createMockClient({ responseBody: paginated });

    const result = await client.ads.list({
      status: ["active", "paused"],
      platform: "meta_ads",
      adAccountId: "acc_1",
      campaignId: "camp_1",
      adSetId: "set_1",
      hasDelivery: true,
      minSpend: 5,
      source: "postproxy",
      from: new Date("2026-11-01T00:00:00Z"),
      to: "2026-11-30",
      search: "spring",
      sort: "spend_desc",
      page: 2,
      perPage: 50,
    });

    expect(result.total).toBe(1);
    expect(result.data[0].metrics.spend).toBe(12.5);

    const [req] = getRequests();
    expect(req.method).toBe("GET");
    expect(urlOf(req).pathname).toBe("/api/ads");
    expect(queryOf(req)).toEqual({
      status: "active,paused",
      platform: "meta_ads",
      ad_account_id: "acc_1",
      campaign_id: "camp_1",
      ad_set_id: "set_1",
      has_delivery: "true",
      min_spend: "5",
      source: "postproxy",
      from: "2026-11-01T00:00:00.000Z",
      to: "2026-11-30",
      search: "spring",
      sort: "spend_desc",
      page: "2",
      per_page: "50",
    });
  });

  it("gets, creates, updates and deletes an ad", async () => {
    const { client, getRequests } = createMockClient({ responseBody: ad });

    await client.ads.get("ad_1", { live: true });
    await client.ads.create(
      { ad_account_id: "acc_1", page_id: "pg_1", link: "https://example.com", budget: 10 },
      { idempotencyKey: "idem-1" },
    );
    await client.ads.update("ad_1", { name: "Renamed", status: "paused" });
    await client.ads.delete("ad_1");

    const [get, create, update, del] = getRequests();
    expect(get.method).toBe("GET");
    expect(urlOf(get).pathname).toBe("/api/ads/ad_1");
    expect(queryOf(get)).toEqual({ live: "true" });

    expect(create.method).toBe("POST");
    expect(urlOf(create).pathname).toBe("/api/ads");
    expect(create.body).toEqual({
      ad_account_id: "acc_1",
      page_id: "pg_1",
      link: "https://example.com",
      budget: 10,
    });
    expect(create.headers["Idempotency-Key"]).toBe("idem-1");

    expect(update.method).toBe("PATCH");
    expect(urlOf(update).pathname).toBe("/api/ads/ad_1");
    expect(update.body).toEqual({ name: "Renamed", status: "paused" });

    expect(del.method).toBe("DELETE");
    expect(urlOf(del).pathname).toBe("/api/ads/ad_1");
  });

  it("pauses, resumes and archives", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...ad, updated: false, skipped_reason: "Already paused" },
    });

    const paused = await client.ads.pause("ad_1");
    await client.ads.resume("ad_1");
    await client.ads.archive("ad_1");

    expect(paused.updated).toBe(false);
    expect(paused.skipped_reason).toBe("Already paused");
    expect(getRequests().map((r) => `${r.method} ${urlOf(r).pathname}`)).toEqual([
      "POST /api/ads/ad_1/pause",
      "POST /api/ads/ad_1/resume",
      "POST /api/ads/ad_1/archive",
    ]);
  });

  it("boosts a post", async () => {
    const { client, getRequests } = createMockClient({ responseBody: ad });

    await client.ads.boostPost({
      ad_account_id: "acc_1",
      post_id: "post_1",
      budget: { amount: 20, type: "daily" },
      targeting: { locations: { countries: ["US"] } },
    });

    const [req] = getRequests();
    expect(req.method).toBe("POST");
    expect(urlOf(req).pathname).toBe("/api/ads/boost_post");
    expect(req.body).toEqual({
      ad_account_id: "acc_1",
      post_id: "post_1",
      budget: { amount: 20, type: "daily" },
      targeting: { locations: { countries: ["US"] } },
    });
  });

  it("reads analytics, review and preview", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });

    await client.ads.analytics("ad_1", {
      from: "2026-11-01",
      to: "2026-11-30",
      breakdowns: ["age", "gender"],
    });
    await client.ads.review("ad_1");
    await client.ads.preview("ad_1", { formats: ["MOBILE_FEED_STANDARD", "INSTAGRAM_STORY"] });

    const [analytics, review, preview] = getRequests();
    expect(urlOf(analytics).pathname).toBe("/api/ads/ad_1/analytics");
    expect(queryOf(analytics)).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
      breakdowns: "age,gender",
    });
    expect(urlOf(review).pathname).toBe("/api/ads/ad_1/review");
    expect(urlOf(preview).pathname).toBe("/api/ads/ad_1/preview");
    expect(queryOf(preview)).toEqual({ formats: "MOBILE_FEED_STANDARD,INSTAGRAM_STORY" });
  });

  it("reads the tree and insights", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { ...paginated, data: [{ ...ad, kind: "campaign", ad_sets: [{ ...ad, kind: "ad_set", ads: [ad] }] }] },
    });

    const tree = await client.ads.tree({ depth: "ad", status: "active", adAccountId: "acc_1" });
    expect(tree.data[0].ad_sets?.[0].ads?.[0].id).toBe("ad_1");

    await client.ads.insights({
      level: "campaign",
      ids: ["camp_1", "camp_2"],
      from: "2026-11-01",
      metrics: ["spend", "clicks"],
      breakdowns: "country",
      pageToken: "tok",
    });

    const [treeReq, insights] = getRequests();
    expect(urlOf(treeReq).pathname).toBe("/api/ads/tree");
    expect(queryOf(treeReq)).toEqual({ depth: "ad", status: "active", ad_account_id: "acc_1" });
    expect(urlOf(insights).pathname).toBe("/api/ads/insights");
    expect(queryOf(insights)).toEqual({
      level: "campaign",
      ids: "camp_1,camp_2",
      from: "2026-11-01",
      metrics: "spend,clicks",
      breakdowns: "country",
      page_token: "tok",
    });
  });

  it("looks up targeting", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: { data: [{ id: "6003", name: "Coffee", type: "interest" }], next_page_token: null, cached: false },
    });

    const found = await client.ads.searchTargeting({
      type: "location",
      q: "berl",
      profileId: "prof_1",
      locationType: "city",
      countryCode: "DE",
      regionId: "r1",
      limit: 10,
    });
    expect(found.data[0].name).toBe("Coffee");
    await client.ads.browseTargeting({ adAccountId: "acc_1" });
    await client.ads.dsaRecommendations({ adAccountId: "acc_1" });

    const [search, browse, dsa] = getRequests();
    expect(urlOf(search).pathname).toBe("/api/ads/search_targeting");
    expect(queryOf(search)).toEqual({
      type: "location",
      q: "berl",
      profile_id: "prof_1",
      location_type: "city",
      country_code: "DE",
      region_id: "r1",
      limit: "10",
    });
    expect(urlOf(browse).pathname).toBe("/api/ads/browse_targeting");
    expect(queryOf(browse)).toEqual({ ad_account_id: "acc_1" });
    expect(urlOf(dsa).pathname).toBe("/api/ads/dsa_recommendations");
    expect(queryOf(dsa)).toEqual({ ad_account_id: "acc_1" });
  });

  it("passes profileGroupId as a query parameter", async () => {
    const { client, getRequests } = createMockClient({ responseBody: paginated });
    await client.ads.list({ profileGroupId: "pg_1" });
    expect(queryOf(getRequests()[0])).toEqual({ profile_group_id: "pg_1" });
  });
});

describe("AdAccountsResource", () => {
  it("lists, gets, checks health and lists identities", async () => {
    const { client, getRequests } = createMockClient({ responseBody: {} });

    await client.ads.accounts.list({ profileId: "prof_1", platform: "tiktok_ads", live: true, page: 1, perPage: 10 });
    await client.ads.accounts.get("acc_1", { live: true });
    await client.ads.accounts.health("acc_1", { profileId: "prof_1" });
    await client.ads.accounts.identities("acc_1");

    const [list, get, health, identities] = getRequests();
    expect(urlOf(list).pathname).toBe("/api/ads/ad_accounts");
    expect(queryOf(list)).toEqual({
      profile_id: "prof_1",
      platform: "tiktok_ads",
      live: "true",
      page: "1",
      per_page: "10",
    });
    expect(urlOf(get).pathname).toBe("/api/ads/ad_accounts/acc_1");
    expect(queryOf(get)).toEqual({ live: "true" });
    expect(urlOf(health).pathname).toBe("/api/ads/ad_accounts/acc_1/health");
    expect(queryOf(health)).toEqual({ profile_id: "prof_1" });
    expect(urlOf(identities).pathname).toBe("/api/ads/ad_accounts/acc_1/identities");
    expect(getRequests().every((r) => r.method === "GET")).toBe(true);
  });
});

describe("AdCampaignsResource", () => {
  it("covers CRUD, status and analytics under /ads/campaigns", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { ...ad, kind: "campaign" } });

    await client.ads.campaigns.list({ includeEmpty: false });
    await client.ads.campaigns.get("camp_1");
    await client.ads.campaigns.create({ ad_account_id: "acc_1", name: "Spring", goal: "traffic" });
    await client.ads.campaigns.update("camp_1", { budget: { amount: 30, type: "daily" } });
    await client.ads.campaigns.pause("camp_1");
    await client.ads.campaigns.resume("camp_1");
    await client.ads.campaigns.archive("camp_1");
    await client.ads.campaigns.analytics("camp_1", { breakdowns: "country" });
    await client.ads.campaigns.delete("camp_1");

    const reqs = getRequests();
    expect(reqs.map((r) => `${r.method} ${urlOf(r).pathname}`)).toEqual([
      "GET /api/ads/campaigns",
      "GET /api/ads/campaigns/camp_1",
      "POST /api/ads/campaigns",
      "PATCH /api/ads/campaigns/camp_1",
      "POST /api/ads/campaigns/camp_1/pause",
      "POST /api/ads/campaigns/camp_1/resume",
      "POST /api/ads/campaigns/camp_1/archive",
      "GET /api/ads/campaigns/camp_1/analytics",
      "DELETE /api/ads/campaigns/camp_1",
    ]);
    expect(queryOf(reqs[0])).toEqual({ include_empty: "false" });
    expect(reqs[2].body).toEqual({ ad_account_id: "acc_1", name: "Spring", goal: "traffic" });
    expect(reqs[3].body).toEqual({ budget: { amount: 30, type: "daily" } });
  });

  it("updates statuses in bulk", async () => {
    const { client, getRequests } = createMockClient({
      responseBody: {
        status: "paused",
        data: [
          { id: "camp_1", ok: true, updated: true, status: "paused" },
          { id: "camp_2", ok: false, error: "Not found" },
        ],
      },
    });

    const result = await client.ads.campaigns.updateStatuses(["camp_1", "camp_2"], "paused");
    expect(result.data[1].error).toBe("Not found");

    const [req] = getRequests();
    expect(req.method).toBe("POST");
    expect(urlOf(req).pathname).toBe("/api/ads/campaigns/update_statuses");
    expect(req.body).toEqual({ campaign_ids: ["camp_1", "camp_2"], status: "paused" });
  });

  it("reads and updates targeting and the ad schedule", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [] } });

    await client.ads.campaigns.targeting("camp_1");
    await client.ads.campaigns.updateTargeting("camp_1", {
      locations: ["2840"],
      devices: [{ device: "mobile", bid_modifier: 1.2 }],
    });
    await client.ads.campaigns.adSchedule("camp_1");
    await client.ads.campaigns.updateAdSchedule("camp_1", [
      { day: "monday", start: "09:00", end: "17:00", bid_modifier: 1.5 },
    ]);

    const [targeting, updateTargeting, schedule, updateSchedule] = getRequests();
    expect(`${targeting.method} ${urlOf(targeting).pathname}`).toBe("GET /api/ads/campaigns/camp_1/targeting");
    expect(`${updateTargeting.method} ${urlOf(updateTargeting).pathname}`).toBe("PATCH /api/ads/campaigns/camp_1/targeting");
    expect(updateTargeting.body).toEqual({
      locations: ["2840"],
      devices: [{ device: "mobile", bid_modifier: 1.2 }],
    });
    expect(`${schedule.method} ${urlOf(schedule).pathname}`).toBe("GET /api/ads/campaigns/camp_1/ad_schedule");
    expect(`${updateSchedule.method} ${urlOf(updateSchedule).pathname}`).toBe("PATCH /api/ads/campaigns/camp_1/ad_schedule");
    expect(updateSchedule.body).toEqual({
      schedule: [{ day: "monday", start: "09:00", end: "17:00", bid_modifier: 1.5 }],
    });
  });
});

describe("AdSetsResource", () => {
  it("covers CRUD, status and analytics under /ads/ad_sets", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { ...ad, kind: "ad_set" } });

    await client.ads.adSets.list({ campaignId: "camp_1" });
    await client.ads.adSets.get("set_1");
    await client.ads.adSets.create({ ad_account_id: "acc_1", campaign_id: "camp_1", name: "US" });
    await client.ads.adSets.update("set_1", { bid_amount: 1.5 });
    await client.ads.adSets.pause("set_1");
    await client.ads.adSets.resume("set_1");
    await client.ads.adSets.archive("set_1");
    await client.ads.adSets.analytics("set_1");
    await client.ads.adSets.delete("set_1");

    const reqs = getRequests();
    expect(reqs.map((r) => `${r.method} ${urlOf(r).pathname}`)).toEqual([
      "GET /api/ads/ad_sets",
      "GET /api/ads/ad_sets/set_1",
      "POST /api/ads/ad_sets",
      "PATCH /api/ads/ad_sets/set_1",
      "POST /api/ads/ad_sets/set_1/pause",
      "POST /api/ads/ad_sets/set_1/resume",
      "POST /api/ads/ad_sets/set_1/archive",
      "GET /api/ads/ad_sets/set_1/analytics",
      "DELETE /api/ads/ad_sets/set_1",
    ]);
    expect(queryOf(reqs[0])).toEqual({ campaign_id: "camp_1" });
    expect(reqs[2].body).toEqual({ ad_account_id: "acc_1", campaign_id: "camp_1", name: "US" });
  });
});

describe("AdKeywordsResource", () => {
  it("lists, creates, updates and deletes keywords", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [{ id: "11~22" }] } });

    await client.ads.keywords.list({
      adAccountId: "acc_1",
      adSetId: "set_1",
      status: "active",
      from: "2026-11-01",
      to: "2026-11-30",
    });
    const created = await client.ads.keywords.create({
      adAccountId: "acc_1",
      adSetId: "set_1",
      keywords: ["running shoes", { text: "trail shoes", match_type: "phrase", bid: 1.2 }],
    });
    expect(created.data[0].id).toBe("11~22");
    await client.ads.keywords.update("11~22", { adAccountId: "acc_1", status: "paused", bid: 2 });
    await client.ads.keywords.delete("11~22", { adAccountId: "acc_1" });

    const [list, create, update, del] = getRequests();
    expect(`${list.method} ${urlOf(list).pathname}`).toBe("GET /api/ads/keywords");
    expect(queryOf(list)).toEqual({
      ad_account_id: "acc_1",
      ad_set_id: "set_1",
      status: "active",
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(`${create.method} ${urlOf(create).pathname}`).toBe("POST /api/ads/keywords");
    expect(create.body).toEqual({
      ad_account_id: "acc_1",
      ad_set_id: "set_1",
      keywords: ["running shoes", { text: "trail shoes", match_type: "phrase", bid: 1.2 }],
    });
    expect(update.method).toBe("PATCH");
    expect(update.url).toContain("/api/ads/keywords/11~22");
    expect(update.body).toEqual({ ad_account_id: "acc_1", status: "paused", bid: 2 });
    expect(del.method).toBe("DELETE");
    expect(del.url).toContain("/api/ads/keywords/11~22");
    expect(queryOf(del)).toEqual({ ad_account_id: "acc_1" });
  });

  it("manages negative keywords", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [] } });

    await client.ads.keywords.listNegative({ adAccountId: "acc_1", campaignId: "camp_1" });
    await client.ads.keywords.createNegative({
      adAccountId: "acc_1",
      campaignId: "camp_1",
      keywords: ["free"],
    });
    await client.ads.keywords.deleteNegative("campaign~1~2", { adAccountId: "acc_1" });

    const [list, create, del] = getRequests();
    expect(`${list.method} ${urlOf(list).pathname}`).toBe("GET /api/ads/negative_keywords");
    expect(queryOf(list)).toEqual({ ad_account_id: "acc_1", campaign_id: "camp_1" });
    expect(`${create.method} ${urlOf(create).pathname}`).toBe("POST /api/ads/negative_keywords");
    expect(create.body).toEqual({ ad_account_id: "acc_1", campaign_id: "camp_1", keywords: ["free"] });
    expect(del.method).toBe("DELETE");
    expect(del.url).toContain("/api/ads/negative_keywords/campaign~1~2");
    expect(queryOf(del)).toEqual({ ad_account_id: "acc_1" });
  });

  it("reads search terms, ideas and historical metrics", async () => {
    const { client, getRequests } = createMockClient({ responseBody: { data: [] } });

    await client.ads.keywords.searchTerms({ adAccountId: "acc_1", campaignId: "camp_1", from: "2026-11-01" });
    await client.ads.keywords.generateIdeas({
      adAccountId: "acc_1",
      keywords: ["shoes"],
      url: "https://example.com",
      locations: ["2840"],
      language: "1000",
    });
    await client.ads.keywords.historicalMetrics({ adAccountId: "acc_1", keywords: ["shoes"] });

    const [terms, ideas, metrics] = getRequests();
    expect(`${terms.method} ${urlOf(terms).pathname}`).toBe("GET /api/ads/search_terms");
    expect(queryOf(terms)).toEqual({ ad_account_id: "acc_1", campaign_id: "camp_1", from: "2026-11-01" });
    expect(`${ideas.method} ${urlOf(ideas).pathname}`).toBe("POST /api/ads/generate_keyword_ideas");
    expect(ideas.body).toEqual({
      ad_account_id: "acc_1",
      keywords: ["shoes"],
      url: "https://example.com",
      locations: ["2840"],
      language: "1000",
    });
    expect(`${metrics.method} ${urlOf(metrics).pathname}`).toBe("POST /api/ads/keyword_historical_metrics");
    expect(metrics.body).toEqual({ ad_account_id: "acc_1", keywords: ["shoes"] });
  });
});
