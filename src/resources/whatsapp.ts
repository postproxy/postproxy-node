import type { PostProxy } from "../client";

type WhatsAppResponse = Record<string, unknown>;

interface ReadOptions {
  profileGroupId?: string;
}

interface WriteOptions {
  profileGroupId?: string;
  idempotencyKey?: string;
}

// WhatsApp number administration: registration, business profile, display
// name, username, blocked users, groups and conversion events.
//
// `phoneNumberId` is the placement id from `profiles.placements(profileId)`.
// Dataset and conversion calls are account-level and don't take one.
export class WhatsAppResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  private async call(
    method: string,
    profileId: string,
    action: string,
    data: Record<string, unknown>,
    options: WriteOptions,
  ): Promise<WhatsAppResponse> {
    const path = `/profiles/${profileId}/whatsapp/${action}`;
    const compact: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value != null) compact[key] = value;
    }

    if (method === "GET" || method === "DELETE") {
      const params: Record<string, string> = {};
      for (const [key, value] of Object.entries(compact)) {
        params[key] = String(value);
      }
      return (await this.client.request(method, path, {
        params,
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      })) as WhatsAppResponse;
    }

    return (await this.client.request(method, path, {
      json: compact,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as WhatsAppResponse;
  }

  // --- Phone number ---

  async numberInfo(profileId: string, phoneNumberId: string, options: ReadOptions = {}): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "number_info", { phone_number_id: phoneNumberId }, options);
  }

  // `pin` is the 6-digit two-step verification PIN.
  async registerPhoneNumber(
    profileId: string,
    phoneNumberId: string,
    pin: string,
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("POST", profileId, "register_phone_number", { phone_number_id: phoneNumberId, pin }, options);
  }

  async requestVerificationCode(
    profileId: string,
    phoneNumberId: string,
    options: WriteOptions & { method?: "SMS" | "VOICE"; language?: string } = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "request_verification_code",
      { phone_number_id: phoneNumberId, method: options.method, language: options.language },
      options,
    );
  }

  async verifyPhoneNumber(
    profileId: string,
    phoneNumberId: string,
    code: string,
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("POST", profileId, "verify_phone_number", { phone_number_id: phoneNumberId, code }, options);
  }

  // --- Business profile ---

  async businessProfile(profileId: string, phoneNumberId: string, options: ReadOptions = {}): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "business_profile", { phone_number_id: phoneNumberId }, options);
  }

  async updateBusinessProfile(
    profileId: string,
    phoneNumberId: string,
    fields: {
      about?: string;
      address?: string;
      description?: string;
      email?: string;
      websites?: string[];
      vertical?: string;
    },
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("PATCH", profileId, "update_business_profile", { phone_number_id: phoneNumberId, ...fields }, options);
  }

  // Pass a public `url`, or base64 `data` with its `content_type`
  // (image/jpeg or image/png).
  async updateBusinessProfilePhoto(
    profileId: string,
    phoneNumberId: string,
    photo: { url?: string; data?: string; contentType?: string },
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "update_business_profile_photo",
      { phone_number_id: phoneNumberId, url: photo.url, data: photo.data, content_type: photo.contentType },
      options,
    );
  }

  // --- Display name ---

  async displayName(profileId: string, phoneNumberId: string, options: ReadOptions = {}): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "display_name", { phone_number_id: phoneNumberId }, options);
  }

  // Meta reviews the new name; the outcome arrives as the
  // `placement.name_status_updated` webhook.
  async requestDisplayNameChange(
    profileId: string,
    phoneNumberId: string,
    displayName: string,
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "request_display_name_change",
      { phone_number_id: phoneNumberId, display_name: displayName },
      options,
    );
  }

  // --- Username ---

  async username(profileId: string, phoneNumberId: string, options: ReadOptions = {}): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "username", { phone_number_id: phoneNumberId }, options);
  }

  async setUsername(
    profileId: string,
    phoneNumberId: string,
    username: string,
    options: WriteOptions & { transferAction?: "none" | "force_transfer" } = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "PUT",
      profileId,
      "set_username",
      { phone_number_id: phoneNumberId, username, transfer_action: options.transferAction },
      options,
    );
  }

  async deleteUsername(profileId: string, phoneNumberId: string, options: WriteOptions = {}): Promise<WhatsAppResponse> {
    return this.call("DELETE", profileId, "delete_username", { phone_number_id: phoneNumberId }, options);
  }

  async usernameSuggestions(profileId: string, phoneNumberId: string, options: ReadOptions = {}): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "username_suggestions", { phone_number_id: phoneNumberId }, options);
  }

  // --- Blocked users ---

  async blockedUsers(
    profileId: string,
    phoneNumberId: string,
    options: ReadOptions & { limit?: number; after?: string } = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "GET",
      profileId,
      "blocked_users",
      { phone_number_id: phoneNumberId, limit: options.limit, after: options.after },
      options,
    );
  }

  async blockedUserStatus(
    profileId: string,
    phoneNumberId: string,
    user: string,
    options: ReadOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "blocked_user_status", { phone_number_id: phoneNumberId, user }, options);
  }

  // `users` are phone numbers or WhatsApp ids.
  async blockUsers(
    profileId: string,
    phoneNumberId: string,
    users: string[],
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("POST", profileId, "block_users", { phone_number_id: phoneNumberId, users }, options);
  }

  async unblockUsers(
    profileId: string,
    phoneNumberId: string,
    users: string[],
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("POST", profileId, "unblock_users", { phone_number_id: phoneNumberId, users }, options);
  }

  // --- Groups ---

  async groups(
    profileId: string,
    phoneNumberId: string,
    options: ReadOptions & { limit?: number; after?: string } = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "GET",
      profileId,
      "groups",
      { phone_number_id: phoneNumberId, limit: options.limit, after: options.after },
      options,
    );
  }

  async createGroup(
    profileId: string,
    phoneNumberId: string,
    subject: string,
    options: WriteOptions & {
      description?: string;
      joinApprovalMode?: "approval_required" | "auto_approve";
    } = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "create_group",
      {
        phone_number_id: phoneNumberId,
        subject,
        description: options.description,
        join_approval_mode: options.joinApprovalMode,
      },
      options,
    );
  }

  async group(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    options: ReadOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "group", { phone_number_id: phoneNumberId, group_id: groupId }, options);
  }

  async updateGroup(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    changes: {
      subject?: string;
      description?: string;
      joinApprovalMode?: "approval_required" | "auto_approve";
    },
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "PATCH",
      profileId,
      "update_group",
      {
        phone_number_id: phoneNumberId,
        group_id: groupId,
        subject: changes.subject,
        description: changes.description,
        join_approval_mode: changes.joinApprovalMode,
      },
      options,
    );
  }

  async deleteGroup(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("DELETE", profileId, "delete_group", { phone_number_id: phoneNumberId, group_id: groupId }, options);
  }

  async addGroupParticipants(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    phoneNumbers: string[],
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "add_group_participants",
      { phone_number_id: phoneNumberId, group_id: groupId, phone_numbers: phoneNumbers },
      options,
    );
  }

  async removeGroupParticipants(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    phoneNumbers: string[],
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "remove_group_participants",
      { phone_number_id: phoneNumberId, group_id: groupId, phone_numbers: phoneNumbers },
      options,
    );
  }

  async createGroupInviteLink(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "create_group_invite_link",
      { phone_number_id: phoneNumberId, group_id: groupId },
      options,
    );
  }

  async groupJoinRequests(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    options: ReadOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "GET",
      profileId,
      "group_join_requests",
      { phone_number_id: phoneNumberId, group_id: groupId },
      options,
    );
  }

  async approveGroupJoinRequests(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    phoneNumbers: string[],
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "approve_group_join_requests",
      { phone_number_id: phoneNumberId, group_id: groupId, phone_numbers: phoneNumbers },
      options,
    );
  }

  async rejectGroupJoinRequests(
    profileId: string,
    phoneNumberId: string,
    groupId: string,
    phoneNumbers: string[],
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call(
      "POST",
      profileId,
      "reject_group_join_requests",
      { phone_number_id: phoneNumberId, group_id: groupId, phone_numbers: phoneNumbers },
      options,
    );
  }

  // --- Conversions (account-level) ---

  async dataset(profileId: string, options: ReadOptions = {}): Promise<WhatsAppResponse> {
    return this.call("GET", profileId, "dataset", {}, options);
  }

  async createDataset(profileId: string, options: WriteOptions = {}): Promise<WhatsAppResponse> {
    return this.call("POST", profileId, "create_dataset", {}, options);
  }

  // Report a conversion (e.g. Purchase, LeadSubmitted) back to Meta for a
  // click-to-WhatsApp ad. Identify the person by `chat_id` or `phone`.
  async sendConversionEvent(
    profileId: string,
    event: {
      event_name: string;
      event_id: string;
      chat_id?: string;
      phone?: string;
      dataset_id?: string;
      event_time?: number | string;
      email?: string;
      external_id?: string;
      currency?: string;
      value?: number;
      content_ids?: string[];
      test_code?: string;
    },
    options: WriteOptions = {},
  ): Promise<WhatsAppResponse> {
    return this.call("POST", profileId, "send_conversion_event", { ...event }, options);
  }

  // --- Media ---

  // Download an inbound media file (e.g. from a message attachment's
  // `external_id`). Returns the raw bytes.
  async media(
    profileId: string,
    phoneNumberId: string,
    mediaId: string,
    options: ReadOptions = {},
  ): Promise<{ data: ArrayBuffer; contentType: string | null }> {
    return (await this.client.request("GET", `/profiles/${profileId}/whatsapp/media`, {
      params: { phone_number_id: phoneNumberId, media_id: mediaId },
      profileGroupId: options.profileGroupId,
      raw: true,
    })) as { data: ArrayBuffer; contentType: string | null };
  }
}
