import type { PostProxy } from "../client";
import type { AccountPlacement, PaginatedResponse } from "../types";

// Account-wide API keys only — placements span profile groups.
export class PlacementsResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  async list(
    options: { page?: number; perPage?: number } = {},
  ): Promise<PaginatedResponse<AccountPlacement>> {
    const params: Record<string, string> = {};
    if (options.page != null) params.page = String(options.page);
    if (options.perPage != null) params.per_page = String(options.perPage);

    return (await this.client.request("GET", "/placements", {
      params,
    })) as PaginatedResponse<AccountPlacement>;
  }

  // When the same placement is reachable through several connected profiles,
  // choose which one PostProxy posts and reads through.
  async setActiveProfile(
    id: string,
    profileId: string,
    options: { idempotencyKey?: string } = {},
  ): Promise<AccountPlacement> {
    return (await this.client.request(
      "PATCH",
      `/placements/${id}/set_active_profile`,
      {
        json: { profile_id: profileId },
        idempotencyKey: options.idempotencyKey,
      },
    )) as AccountPlacement;
  }
}
