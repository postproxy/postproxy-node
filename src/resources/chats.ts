import type { PostProxy } from "../client";
import type {
  AcceptedResponse,
  Chat,
  PaginatedResponse,
  ThreadOwner,
} from "../types";

export class ChatsResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  async list(
    profileId: string,
    options: {
      page?: number;
      perPage?: number;
      before?: Date | string;
      after?: Date | string;
      profileGroupId?: string;
    } = {},
  ): Promise<PaginatedResponse<Chat>> {
    const params: Record<string, string> = {};

    if (options.page != null) params.page = String(options.page);
    if (options.perPage != null) params.per_page = String(options.perPage);
    if (options.before) {
      params.before =
        options.before instanceof Date
          ? options.before.toISOString()
          : options.before;
    }
    if (options.after) {
      params.after =
        options.after instanceof Date
          ? options.after.toISOString()
          : options.after;
    }

    return (await this.client.request("GET", `/profiles/${profileId}/chats`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<Chat>;
  }

  async create(
    profileId: string,
    participantExternalId: string,
    options: {
      participantUsername?: string;
      participantName?: string;
      // Required for WhatsApp: the phone number id from `profiles.placements()`.
      placementId?: string;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<Chat> {
    const json: Record<string, unknown> = {
      participant_external_id: participantExternalId,
    };
    if (options.participantUsername != null)
      json.participant_username = options.participantUsername;
    if (options.participantName != null)
      json.participant_name = options.participantName;
    if (options.placementId != null) json.placement_id = options.placementId;

    return (await this.client.request("POST", `/profiles/${profileId}/chats`, {
      json,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Chat;
  }

  async get(
    chatId: string,
    options: { profileGroupId?: string } = {},
  ): Promise<Chat> {
    return (await this.client.request("GET", `/chats/${chatId}`, {
      profileGroupId: options.profileGroupId,
    })) as Chat;
  }

  async archive(
    chatId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return (await this.client.request("POST", `/chats/${chatId}/archive`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Chat;
  }

  async unarchive(
    chatId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return (await this.client.request("DELETE", `/chats/${chatId}/archive`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Chat;
  }

  // Mark the latest inbound message as read (shows the read receipt).
  async markRead(
    chatId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return (await this.client.request("POST", `/chats/${chatId}/mark_read`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Chat;
  }

  // Typing indicator. Facebook, Instagram and WhatsApp only.
  async startTyping(
    chatId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<AcceptedResponse> {
    return (await this.client.request("POST", `/chats/${chatId}/start_typing`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as AcceptedResponse;
  }

  async stopTyping(
    chatId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<AcceptedResponse> {
    return (await this.client.request("POST", `/chats/${chatId}/stop_typing`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as AcceptedResponse;
  }

  // --- Thread control (Facebook & Instagram) ---
  //
  // Meta gives one app at a time control of a conversation when several share
  // a Page or Instagram inbox. These return the chat, whose
  // `metadata.thread_control` holds the owner Meta reports back.

  // Hand the conversation to another Meta app, e.g. Page Inbox
  // `263902037430900` or Instagram Inbox `1217981644879628`.
  async passThreadControl(
    chatId: string,
    targetAppId: string,
    options: { metadata?: string; profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return this.threadControl(chatId, "pass_thread_control", { target_app_id: targetAppId }, options);
  }

  // Take the conversation from whichever app holds it. Needs Conversation
  // Routing; Instagram must be connected via Facebook.
  async takeThreadControl(
    chatId: string,
    options: { metadata?: string; profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return this.threadControl(chatId, "take_thread_control", {}, options);
  }

  // Give up control; the conversation goes idle.
  async releaseThreadControl(
    chatId: string,
    options: { metadata?: string; profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return this.threadControl(chatId, "release_thread_control", {}, options);
  }

  // Ask the current owner to pass the conversation. Nothing changes until it
  // does — watch for `chat.thread_control_changed`.
  async requestThreadControl(
    chatId: string,
    options: { metadata?: string; profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Chat> {
    return this.threadControl(chatId, "request_thread_control", {}, options);
  }

  // Ask Meta who controls the conversation right now.
  async threadOwner(
    chatId: string,
    options: { profileGroupId?: string } = {},
  ): Promise<ThreadOwner> {
    return (await this.client.request("GET", `/chats/${chatId}/thread_owner`, {
      profileGroupId: options.profileGroupId,
    })) as ThreadOwner;
  }

  private async threadControl(
    chatId: string,
    action: string,
    json: Record<string, unknown>,
    options: { metadata?: string; profileGroupId?: string; idempotencyKey?: string },
  ): Promise<Chat> {
    if (options.metadata != null) json.metadata = options.metadata;
    return (await this.client.request("POST", `/chats/${chatId}/${action}`, {
      json,
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as Chat;
  }
}
