import type { PostProxy } from "../client";
import type {
  AdDeliveryStatus,
  AdInsightsLevel,
  AdPlatform,
  AdSort,
  AdSource,
  AdTreeDepth,
  AdWriteStatus,
} from "../constants";
import type {
  Ad,
  AdAccount,
  AdAccountHealth,
  AdAnalytics,
  AdDeleteResult,
  AdIdentity,
  AdInsights,
  AdKeyword,
  AdKeywordCreated,
  AdKeywordDeleted,
  AdKeywordIdea,
  AdKeywordInput,
  AdKeywordUpdated,
  AdLiveList,
  AdNegativeKeyword,
  AdParams,
  AdPreview,
  AdReview,
  AdScheduleEntry,
  AdScheduleResponse,
  AdSearchTerm,
  AdTargetingOption,
  CampaignStatusesResult,
  CampaignTargeting,
  DsaRecommendations,
  PaginatedResponse,
} from "../types";

interface ReadOptions {
  profileGroupId?: string;
}

interface WriteOptions {
  profileGroupId?: string;
  idempotencyKey?: string;
}

type DateInput = Date | string;

// Filters shared by the ad, ad set, campaign and tree lists.
export interface AdListOptions extends ReadOptions {
  // Delivery statuses; an array is sent comma-separated.
  status?: AdDeliveryStatus | AdDeliveryStatus[];
  platform?: AdPlatform;
  profileId?: string;
  adAccountId?: string;
  // Ignored on the campaigns list.
  campaignId?: string;
  // Applied on the ads list only.
  adSetId?: string;
  platformId?: string;
  postId?: string;
  platformPostId?: string;
  hasDelivery?: boolean;
  minSpend?: number;
  // Campaigns and ad sets only. `false` hides objects with no children.
  includeEmpty?: boolean;
  source?: AdSource;
  // Bounds on the network's creation time.
  from?: DateInput;
  to?: DateInput;
  // Case-insensitive name substring, or an exact platform id.
  search?: string;
  sort?: AdSort;
  page?: number;
  perPage?: number;
}

export interface AdAnalyticsOptions extends ReadOptions {
  // Defaults to the last 30 days.
  from?: DateInput;
  to?: DateInput;
  breakdowns?: string | string[];
}

type QueryValue = string | number | boolean | Date | string[] | null | undefined;

// Drops null/undefined, joins arrays with commas and stringifies the rest.
function query(values: Record<string, QueryValue>): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value == null) continue;
    if (Array.isArray(value)) params[key] = value.join(",");
    else if (value instanceof Date) params[key] = value.toISOString();
    else params[key] = String(value);
  }
  return params;
}

function compact(values: Record<string, unknown>): Record<string, unknown> {
  const json: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value != null) json[key] = value;
  }
  return json;
}

function listQuery(options: AdListOptions): Record<string, string> {
  return query({
    status: options.status,
    platform: options.platform,
    profile_id: options.profileId,
    ad_account_id: options.adAccountId,
    campaign_id: options.campaignId,
    ad_set_id: options.adSetId,
    platform_id: options.platformId,
    post_id: options.postId,
    platform_post_id: options.platformPostId,
    has_delivery: options.hasDelivery,
    min_spend: options.minSpend,
    include_empty: options.includeEmpty,
    source: options.source,
    from: options.from,
    to: options.to,
    search: options.search,
    sort: options.sort,
    page: options.page,
    per_page: options.perPage,
  });
}

// Campaigns, ad sets and ads share one object shape and the same CRUD,
// status and analytics routes; only the path prefix differs.
abstract class AdObjectsResource {
  protected client: PostProxy;
  protected abstract readonly basePath: string;

  constructor(client: PostProxy) {
    this.client = client;
  }

  async list(options: AdListOptions = {}): Promise<PaginatedResponse<Ad>> {
    return (await this.client.request("GET", this.basePath, {
      params: listQuery(options),
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<Ad>;
  }

  // `live: true` refetches from the network before returning.
  async get(
    id: string,
    options: ReadOptions & { live?: boolean } = {},
  ): Promise<Ad> {
    return (await this.client.request("GET", `${this.basePath}/${id}`, {
      params: query({ live: options.live }),
      profileGroupId: options.profileGroupId,
    })) as Ad;
  }

  // `params` is sent as the JSON body with the API's snake_case keys. With
  // `validate_only: true` nothing is created and the result is
  // `{ valid: true, validated: [...] }`.
  async create(params: AdParams, options: WriteOptions = {}): Promise<Ad> {
    return (await this.client.request("POST", this.basePath, {
      json: params,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Ad;
  }

  // Which fields can change depends on the network and the level; anything
  // else throws a 501 `NotSupportedError`.
  async update(
    id: string,
    params: AdParams,
    options: WriteOptions = {},
  ): Promise<Ad> {
    return (await this.client.request("PATCH", `${this.basePath}/${id}`, {
      json: params,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Ad;
  }

  async delete(id: string, options: WriteOptions = {}): Promise<AdDeleteResult> {
    return (await this.client.request("DELETE", `${this.basePath}/${id}`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as AdDeleteResult;
  }

  // The result carries `updated`, and `skipped_reason` when it was a no-op.
  async pause(id: string, options: WriteOptions = {}): Promise<Ad> {
    return this.action(id, "pause", options);
  }

  async resume(id: string, options: WriteOptions = {}): Promise<Ad> {
    return this.action(id, "resume", options);
  }

  // Meta, LinkedIn and Pinterest only.
  async archive(id: string, options: WriteOptions = {}): Promise<Ad> {
    return this.action(id, "archive", options);
  }

  async analytics(
    id: string,
    options: AdAnalyticsOptions = {},
  ): Promise<AdAnalytics> {
    return (await this.client.request(
      "GET",
      `${this.basePath}/${id}/analytics`,
      {
        params: query({
          from: options.from,
          to: options.to,
          breakdowns: options.breakdowns,
        }),
        profileGroupId: options.profileGroupId,
      },
    )) as AdAnalytics;
  }

  private async action(
    id: string,
    action: string,
    options: WriteOptions,
  ): Promise<Ad> {
    return (await this.client.request(
      "POST",
      `${this.basePath}/${id}/${action}`,
      {
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as Ad;
  }
}

export class AdAccountsResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  // `live: true` refetches from the network and needs `profileId`.
  async list(
    options: ReadOptions & {
      profileId?: string;
      platform?: AdPlatform;
      live?: boolean;
      page?: number;
      perPage?: number;
    } = {},
  ): Promise<PaginatedResponse<AdAccount>> {
    return (await this.client.request("GET", "/ads/ad_accounts", {
      params: query({
        profile_id: options.profileId,
        platform: options.platform,
        live: options.live,
        page: options.page,
        per_page: options.perPage,
      }),
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<AdAccount>;
  }

  async get(
    id: string,
    options: ReadOptions & { profileId?: string; live?: boolean } = {},
  ): Promise<AdAccount> {
    return (await this.client.request("GET", `/ads/ad_accounts/${id}`, {
      params: query({ profile_id: options.profileId, live: options.live }),
      profileGroupId: options.profileGroupId,
    })) as AdAccount;
  }

  // Whether the account can run ads right now. Always fetched live.
  async health(
    id: string,
    options: ReadOptions & { profileId?: string } = {},
  ): Promise<AdAccountHealth> {
    return (await this.client.request(
      "GET",
      `/ads/ad_accounts/${id}/health`,
      {
        params: query({ profile_id: options.profileId }),
        profileGroupId: options.profileGroupId,
      },
    )) as AdAccountHealth;
  }

  // TikTok only: the identities an ad can be published as.
  async identities(
    id: string,
    options: ReadOptions = {},
  ): Promise<AdLiveList<AdIdentity>> {
    return (await this.client.request(
      "GET",
      `/ads/ad_accounts/${id}/identities`,
      { profileGroupId: options.profileGroupId },
    )) as AdLiveList<AdIdentity>;
  }
}

export class AdCampaignsResource extends AdObjectsResource {
  protected readonly basePath = "/ads/campaigns";

  // Pause or activate up to 50 campaigns in one call. Each entry of `data`
  // reports its own `ok`.
  async updateStatuses(
    campaignIds: string[],
    status: AdWriteStatus,
    options: WriteOptions = {},
  ): Promise<CampaignStatusesResult> {
    return (await this.client.request(
      "POST",
      "/ads/campaigns/update_statuses",
      {
        json: { campaign_ids: campaignIds, status },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as CampaignStatusesResult;
  }

  // Google only: campaign-level locations, languages and device modifiers.
  async targeting(
    id: string,
    options: ReadOptions = {},
  ): Promise<CampaignTargeting> {
    return (await this.client.request(
      "GET",
      `/ads/campaigns/${id}/targeting`,
      { profileGroupId: options.profileGroupId },
    )) as CampaignTargeting;
  }

  // Google only. Each list you send replaces that list.
  async updateTargeting(
    id: string,
    params: {
      locations?: (string | number)[];
      excluded_locations?: (string | number)[];
      languages?: (string | number)[];
      devices?: { device: string; bid_modifier: number }[];
      location_targeting_type?: string;
    },
    options: WriteOptions = {},
  ): Promise<CampaignTargeting> {
    return (await this.client.request(
      "PATCH",
      `/ads/campaigns/${id}/targeting`,
      {
        json: compact(params),
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as CampaignTargeting;
  }

  // Google only.
  async adSchedule(
    id: string,
    options: ReadOptions = {},
  ): Promise<AdScheduleResponse> {
    return (await this.client.request(
      "GET",
      `/ads/campaigns/${id}/ad_schedule`,
      { profileGroupId: options.profileGroupId },
    )) as AdScheduleResponse;
  }

  // Google only. Replaces the schedule; an empty list means all hours.
  async updateAdSchedule(
    id: string,
    schedule: AdScheduleEntry[],
    options: WriteOptions = {},
  ): Promise<AdScheduleResponse> {
    return (await this.client.request(
      "PATCH",
      `/ads/campaigns/${id}/ad_schedule`,
      {
        json: { schedule },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as AdScheduleResponse;
  }
}

export class AdSetsResource extends AdObjectsResource {
  protected readonly basePath = "/ads/ad_sets";
}

// Keywords exist on Google and Pinterest; search terms, keyword ideas and
// historical metrics on Google only. Other networks throw a 501
// `NotSupportedError`. Keyword ids are the network's own, not hashids.
export class AdKeywordsResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  // Pinterest needs `adSetId` or `campaignId`.
  async list(
    options: ReadOptions & {
      adAccountId: string;
      profileId?: string;
      campaignId?: string;
      adSetId?: string;
      status?: AdWriteStatus;
      from?: DateInput;
      to?: DateInput;
    },
  ): Promise<AdLiveList<AdKeyword>> {
    return (await this.client.request("GET", "/ads/keywords", {
      params: query({
        ad_account_id: options.adAccountId,
        profile_id: options.profileId,
        campaign_id: options.campaignId,
        ad_set_id: options.adSetId,
        status: options.status,
        from: options.from,
        to: options.to,
      }),
      profileGroupId: options.profileGroupId,
    })) as AdLiveList<AdKeyword>;
  }

  async create(
    params: {
      adAccountId: string;
      adSetId: string;
      keywords: AdKeywordInput[];
      profileId?: string;
    },
    options: WriteOptions = {},
  ): Promise<AdLiveList<AdKeywordCreated>> {
    return (await this.client.request("POST", "/ads/keywords", {
      json: compact({
        ad_account_id: params.adAccountId,
        ad_set_id: params.adSetId,
        keywords: params.keywords,
        profile_id: params.profileId,
      }),
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as AdLiveList<AdKeywordCreated>;
  }

  // Google only.
  async update(
    id: string,
    params: {
      adAccountId: string;
      status?: AdWriteStatus;
      bid?: number;
      profileId?: string;
    },
    options: WriteOptions = {},
  ): Promise<AdKeywordUpdated> {
    return (await this.client.request(
      "PATCH",
      `/ads/keywords/${encodeURIComponent(id)}`,
      {
        json: compact({
          ad_account_id: params.adAccountId,
          status: params.status,
          bid: params.bid,
          profile_id: params.profileId,
        }),
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as AdKeywordUpdated;
  }

  async delete(
    id: string,
    params: { adAccountId: string; profileId?: string },
    options: WriteOptions = {},
  ): Promise<AdKeywordDeleted> {
    return (await this.client.request(
      "DELETE",
      `/ads/keywords/${encodeURIComponent(id)}`,
      {
        params: query({
          ad_account_id: params.adAccountId,
          profile_id: params.profileId,
        }),
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as AdKeywordDeleted;
  }

  // One of `campaignId` / `adSetId` is required.
  async listNegative(
    options: ReadOptions & {
      adAccountId: string;
      campaignId?: string;
      adSetId?: string;
      profileId?: string;
    },
  ): Promise<AdLiveList<AdNegativeKeyword>> {
    return (await this.client.request("GET", "/ads/negative_keywords", {
      params: query({
        ad_account_id: options.adAccountId,
        campaign_id: options.campaignId,
        ad_set_id: options.adSetId,
        profile_id: options.profileId,
      }),
      profileGroupId: options.profileGroupId,
    })) as AdLiveList<AdNegativeKeyword>;
  }

  async createNegative(
    params: {
      adAccountId: string;
      keywords: AdKeywordInput[];
      campaignId?: string;
      adSetId?: string;
      profileId?: string;
    },
    options: WriteOptions = {},
  ): Promise<AdLiveList<AdKeywordCreated>> {
    return (await this.client.request("POST", "/ads/negative_keywords", {
      json: compact({
        ad_account_id: params.adAccountId,
        campaign_id: params.campaignId,
        ad_set_id: params.adSetId,
        keywords: params.keywords,
        profile_id: params.profileId,
      }),
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as AdLiveList<AdKeywordCreated>;
  }

  async deleteNegative(
    id: string,
    params: { adAccountId: string; profileId?: string },
    options: WriteOptions = {},
  ): Promise<AdKeywordDeleted> {
    return (await this.client.request(
      "DELETE",
      `/ads/negative_keywords/${encodeURIComponent(id)}`,
      {
        params: query({
          ad_account_id: params.adAccountId,
          profile_id: params.profileId,
        }),
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as AdKeywordDeleted;
  }

  // Google only. The queries people typed that triggered the ads.
  async searchTerms(
    options: ReadOptions & {
      adAccountId: string;
      campaignId?: string;
      adSetId?: string;
      profileId?: string;
      from?: DateInput;
      to?: DateInput;
    },
  ): Promise<AdLiveList<AdSearchTerm>> {
    return (await this.client.request("GET", "/ads/search_terms", {
      params: query({
        ad_account_id: options.adAccountId,
        campaign_id: options.campaignId,
        ad_set_id: options.adSetId,
        profile_id: options.profileId,
        from: options.from,
        to: options.to,
      }),
      profileGroupId: options.profileGroupId,
    })) as AdLiveList<AdSearchTerm>;
  }

  // Google only. Seed with up to 20 `keywords` and/or a `url`. `locations`
  // and `language` are ids from `ads.searchTargeting()`.
  async generateIdeas(
    params: {
      adAccountId: string;
      keywords?: string[];
      url?: string;
      locations?: (string | number)[];
      language?: string | number;
      profileId?: string;
    },
    options: WriteOptions = {},
  ): Promise<AdLiveList<AdKeywordIdea>> {
    return (await this.client.request("POST", "/ads/generate_keyword_ideas", {
      json: compact({
        ad_account_id: params.adAccountId,
        keywords: params.keywords,
        url: params.url,
        locations: params.locations,
        language: params.language,
        profile_id: params.profileId,
      }),
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as AdLiveList<AdKeywordIdea>;
  }

  // Google only. Rows add `monthly_searches`.
  async historicalMetrics(
    params: {
      adAccountId: string;
      keywords: string[];
      locations?: (string | number)[];
      language?: string | number;
      profileId?: string;
    },
    options: WriteOptions = {},
  ): Promise<AdLiveList<AdKeywordIdea>> {
    return (await this.client.request(
      "POST",
      "/ads/keyword_historical_metrics",
      {
        json: compact({
          ad_account_id: params.adAccountId,
          keywords: params.keywords,
          locations: params.locations,
          language: params.language,
          profile_id: params.profileId,
        }),
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as AdLiveList<AdKeywordIdea>;
  }
}

// Ads across Meta, Google, LinkedIn, Pinterest and TikTok. Ad accounts,
// campaigns, ad sets and keywords live on `accounts`, `campaigns`, `adSets`
// and `keywords`.
//
// Create, update and boost bodies differ per network, so they are passed
// through as-is with the API's snake_case keys. Whatever a network has no
// equivalent for throws a 501 `NotSupportedError`.
export class AdsResource extends AdObjectsResource {
  protected readonly basePath = "/ads";

  readonly accounts: AdAccountsResource;
  readonly campaigns: AdCampaignsResource;
  readonly adSets: AdSetsResource;
  readonly keywords: AdKeywordsResource;

  constructor(client: PostProxy) {
    super(client);
    this.accounts = new AdAccountsResource(client);
    this.campaigns = new AdCampaignsResource(client);
    this.adSets = new AdSetsResource(client);
    this.keywords = new AdKeywordsResource(client);
  }

  // Promote an existing post: pass `post_id` (a Postproxy post) or
  // `platform_post_id`, plus `ad_account_id`. Not available on Google.
  async boostPost(params: AdParams, options: WriteOptions = {}): Promise<Ad> {
    return (await this.client.request("POST", "/ads/boost_post", {
      json: params,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Ad;
  }

  // Review state straight from the network; `issues` are the campaign's.
  async review(id: string, options: ReadOptions = {}): Promise<AdReview> {
    return (await this.client.request("GET", `/ads/${id}/review`, {
      profileGroupId: options.profileGroupId,
    })) as AdReview;
  }

  // Meta and Pinterest only.
  async preview(
    id: string,
    options: ReadOptions & { formats?: string | string[] } = {},
  ): Promise<AdPreview> {
    return (await this.client.request("GET", `/ads/${id}/preview`, {
      params: query({ formats: options.formats }),
      profileGroupId: options.profileGroupId,
    })) as AdPreview;
  }

  // Campaigns with their ad sets (`ad_sets`) and ads (`ads`) nested, down to
  // `depth` (default "ad"). Filters apply to the campaigns.
  async tree(
    options: AdListOptions & { depth?: AdTreeDepth } = {},
  ): Promise<PaginatedResponse<Ad>> {
    return (await this.client.request("GET", "/ads/tree", {
      params: { ...listQuery(options), ...query({ depth: options.depth }) },
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<Ad>;
  }

  // Daily metric rows for one ad account. Pass `ids` (up to 50 objects of
  // `level`) or `adAccountId`; follow `next_page_token` with `pageToken`.
  async insights(
    options: ReadOptions & {
      level: AdInsightsLevel;
      ids?: string | string[];
      adAccountId?: string;
      profileId?: string;
      from?: DateInput;
      to?: DateInput;
      metrics?: string | string[];
      breakdowns?: string | string[];
      pageToken?: string;
    },
  ): Promise<AdInsights> {
    return (await this.client.request("GET", "/ads/insights", {
      params: query({
        level: options.level,
        ids: options.ids,
        ad_account_id: options.adAccountId,
        profile_id: options.profileId,
        from: options.from,
        to: options.to,
        metrics: options.metrics,
        breakdowns: options.breakdowns,
        page_token: options.pageToken,
      }),
      profileGroupId: options.profileGroupId,
    })) as AdInsights;
  }

  // Look up targeting options (interests, locations, languages, ...) to use
  // in `targeting`. The accepted `type` values depend on the network.
  async searchTargeting(
    options: ReadOptions & {
      type: string;
      q?: string;
      // Required when the account has more than one ads profile.
      profileId?: string;
      locationType?: string;
      countryCode?: string;
      regionId?: string;
      limit?: number;
    },
  ): Promise<AdLiveList<AdTargetingOption>> {
    return (await this.client.request("GET", "/ads/search_targeting", {
      params: query({
        type: options.type,
        q: options.q,
        profile_id: options.profileId,
        location_type: options.locationType,
        country_code: options.countryCode,
        region_id: options.regionId,
        limit: options.limit,
      }),
      profileGroupId: options.profileGroupId,
    })) as AdLiveList<AdTargetingOption>;
  }

  // Meta only: the full targeting category tree.
  async browseTargeting(
    options: ReadOptions & { adAccountId: string; profileId?: string },
  ): Promise<AdLiveList<AdTargetingOption>> {
    return (await this.client.request("GET", "/ads/browse_targeting", {
      params: query({
        ad_account_id: options.adAccountId,
        profile_id: options.profileId,
      }),
      profileGroupId: options.profileGroupId,
    })) as AdLiveList<AdTargetingOption>;
  }

  // Meta only: suggested `dsa_beneficiary` / `dsa_payor` values.
  async dsaRecommendations(
    options: ReadOptions & { adAccountId: string; profileId?: string },
  ): Promise<DsaRecommendations> {
    return (await this.client.request("GET", "/ads/dsa_recommendations", {
      params: query({
        ad_account_id: options.adAccountId,
        profile_id: options.profileId,
      }),
      profileGroupId: options.profileGroupId,
    })) as DsaRecommendations;
  }
}
