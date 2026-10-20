import type { PostProxy } from "../client";
import type { ApiKey, DeleteResponse, ListResponse } from "../types";

// Manage profile-group-scoped API keys. Requires an account-wide key.
export class ApiKeysResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  async list(): Promise<ListResponse<ApiKey>> {
    return (await this.client.request("GET", "/api_keys")) as ListResponse<ApiKey>;
  }

  // The returned `token` is shown only once.
  async create(
    name: string,
    profileGroupId: string,
    options: { idempotencyKey?: string } = {},
  ): Promise<ApiKey> {
    return (await this.client.request("POST", "/api_keys", {
      json: { name, profile_group_id: profileGroupId },
      idempotencyKey: options.idempotencyKey,
    })) as ApiKey;
  }

  async delete(
    id: string,
    options: { idempotencyKey?: string } = {},
  ): Promise<DeleteResponse> {
    return (await this.client.request("DELETE", `/api_keys/${id}`, {
      idempotencyKey: options.idempotencyKey,
    })) as DeleteResponse;
  }
}
