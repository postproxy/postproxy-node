import type { PostProxy } from "../client";
import type {
  DailyStatsAttribution,
  InstagramAudioType,
  PinterestBoardPrivacy,
  YouTubePrivacy,
  PostSyncStatus,
  PostSyncTrigger,
} from "../constants";
import type {
  Profile,
  Placement,
  AssignedPlacement,
  IceBreaker,
  IceBreakersResponse,
  ListResponse,
  PaginatedResponse,
  PostSync,
  SuccessResponse,
  ProfileStatsResponse,
  DailyStatsResponse,
  FollowerHistoryResponse,
  ParticipantStatus,
  ResolvedMention,
  ChatSync,
  InstagramAvailableAudioResponse,
  InstagramCollaborationInvitesResponse,
  InstagramCollaborationInviteResult,
  PinterestBoardDeleted,
  YouTubePlaylist,
  YouTubePlaylistsResponse,
  YouTubePlaylistDeleted,
} from "../types";

export class ProfilesResource {
  private client: PostProxy;

  constructor(client: PostProxy) {
    this.client = client;
  }

  async list(
    options: { profileGroupId?: string } = {},
  ): Promise<ListResponse<Profile>> {
    return (await this.client.request("GET", "/profiles", {
      profileGroupId: options.profileGroupId,
    })) as ListResponse<Profile>;
  }

  async get(
    id: string,
    options: { profileGroupId?: string } = {},
  ): Promise<Profile> {
    return (await this.client.request("GET", `/profiles/${id}`, {
      profileGroupId: options.profileGroupId,
    })) as Profile;
  }

  async placements(
    id: string,
    options: { profileGroupId?: string } = {},
  ): Promise<ListResponse<Placement>> {
    return (await this.client.request("GET", `/profiles/${id}/placements`, {
      profileGroupId: options.profileGroupId,
    })) as ListResponse<Placement>;
  }

  // `placementId` is required for facebook, linkedin, and telegram profiles.
  async getProfileStats(
    id: string,
    options: {
      placementId?: string;
      from?: string;
      to?: string;
      profileGroupId?: string;
    } = {},
  ): Promise<ProfileStatsResponse> {
    const params: Record<string, string> = {};
    if (options.placementId) params.placement_id = options.placementId;
    if (options.from) params.from = options.from;
    if (options.to) params.to = options.to;

    return (await this.client.request("GET", `/profiles/${id}/stats`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as ProfileStatsResponse;
  }

  // Per-day series. `attribution: "publish"` attributes post metrics to the
  // day the post was published instead of the day they were received.
  async dailyStats(
    id: string,
    options: {
      placementId?: string;
      from?: string;
      to?: string;
      attribution?: DailyStatsAttribution;
      profileGroupId?: string;
    } = {},
  ): Promise<DailyStatsResponse> {
    const params: Record<string, string> = {};
    if (options.placementId) params.placement_id = options.placementId;
    if (options.from) params.from = options.from;
    if (options.to) params.to = options.to;
    if (options.attribution) params.attribution = options.attribution;

    return (await this.client.request("GET", `/profiles/${id}/daily_stats`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as DailyStatsResponse;
  }

  async followerHistory(
    id: string,
    options: {
      placementId?: string;
      from?: string;
      to?: string;
      profileGroupId?: string;
    } = {},
  ): Promise<FollowerHistoryResponse> {
    const params: Record<string, string> = {};
    if (options.placementId) params.placement_id = options.placementId;
    if (options.from) params.from = options.from;
    if (options.to) params.to = options.to;

    return (await this.client.request(
      "GET",
      `/profiles/${id}/follower_history`,
      { params, profileGroupId: options.profileGroupId },
    )) as FollowerHistoryResponse;
  }

  // Instagram only: whether a DM participant is verified and follows you.
  async participantStatus(
    id: string,
    userId: string,
    options: { profileGroupId?: string } = {},
  ): Promise<ParticipantStatus> {
    return (await this.client.request(
      "GET",
      `/profiles/${id}/participants/${encodeURIComponent(userId)}`,
      { profileGroupId: options.profileGroupId },
    )) as ParticipantStatus;
  }

  // LinkedIn only: resolve a company page URL (or vanity name) to the URN used
  // to @-mention it in a post.
  async resolveMention(
    id: string,
    url: string,
    options: { profileGroupId?: string } = {},
  ): Promise<ResolvedMention> {
    return (await this.client.request("GET", `/profiles/${id}/resolve_mention`, {
      params: { url },
      profileGroupId: options.profileGroupId,
    })) as ResolvedMention;
  }

  // Music and original sounds an Instagram reel can attach via
  // `platforms.instagram.audio_id`. Profiles connected via Facebook login only.
  async instagramAvailableAudio(
    id: string,
    options: {
      audioType?: InstagramAudioType;
      searchQuery?: string;
      profileGroupId?: string;
    } = {},
  ): Promise<InstagramAvailableAudioResponse> {
    const params: Record<string, string> = {};
    if (options.audioType) params.audio_type = options.audioType;
    if (options.searchQuery) params.search_query = options.searchQuery;

    return (await this.client.request(
      "GET",
      `/profiles/${id}/instagram/available_audio`,
      { params, profileGroupId: options.profileGroupId },
    )) as InstagramAvailableAudioResponse;
  }

  // Posts from other accounts that invited this Instagram profile as a
  // collaborator. Profiles connected via Facebook login only.
  async instagramCollaborationInvites(
    id: string,
    options: { after?: string; profileGroupId?: string } = {},
  ): Promise<InstagramCollaborationInvitesResponse> {
    const params: Record<string, string> = {};
    if (options.after) params.after = options.after;

    return (await this.client.request(
      "GET",
      `/profiles/${id}/instagram/collaboration_invites`,
      { params, profileGroupId: options.profileGroupId },
    )) as InstagramCollaborationInvitesResponse;
  }

  async acceptInstagramCollaborationInvite(
    id: string,
    mediaId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<InstagramCollaborationInviteResult> {
    return (await this.client.request(
      "POST",
      `/profiles/${id}/instagram/accept_collaboration_invite`,
      {
        json: { media_id: mediaId },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as InstagramCollaborationInviteResult;
  }

  async declineInstagramCollaborationInvite(
    id: string,
    mediaId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<InstagramCollaborationInviteResult> {
    return (await this.client.request(
      "POST",
      `/profiles/${id}/instagram/decline_collaboration_invite`,
      {
        json: { media_id: mediaId },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as InstagramCollaborationInviteResult;
  }

  // Pinterest only. Boards are the profile's placements; the new board's `id`
  // is the `board_id` you publish to.
  async createPinterestBoard(
    id: string,
    name: string,
    options: {
      description?: string;
      privacy?: PinterestBoardPrivacy;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<Placement> {
    const json: Record<string, unknown> = { name };
    if (options.description != null) json.description = options.description;
    if (options.privacy != null) json.privacy = options.privacy;

    return (await this.client.request(
      "POST",
      `/profiles/${id}/pinterest/create_board`,
      {
        json,
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as Placement;
  }

  // Also deletes every Pin on the board, on Pinterest. Cannot be undone.
  async deletePinterestBoard(
    id: string,
    boardId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<PinterestBoardDeleted> {
    return (await this.client.request(
      "DELETE",
      `/profiles/${id}/pinterest/delete_board`,
      {
        params: { board_id: boardId },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as PinterestBoardDeleted;
  }

  // YouTube only. Up to 50 playlists per page.
  async youtubePlaylists(
    id: string,
    options: { pageToken?: string; profileGroupId?: string } = {},
  ): Promise<YouTubePlaylistsResponse> {
    const params: Record<string, string> = {};
    if (options.pageToken) params.page_token = options.pageToken;

    return (await this.client.request(
      "GET",
      `/profiles/${id}/youtube/playlists`,
      { params, profileGroupId: options.profileGroupId },
    )) as YouTubePlaylistsResponse;
  }

  async createYouTubePlaylist(
    id: string,
    title: string,
    options: {
      description?: string;
      privacyStatus?: YouTubePrivacy;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<YouTubePlaylist> {
    const json: Record<string, unknown> = { title };
    if (options.description != null) json.description = options.description;
    if (options.privacyStatus != null)
      json.privacy_status = options.privacyStatus;

    return (await this.client.request(
      "POST",
      `/profiles/${id}/youtube/create_playlist`,
      {
        json,
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as YouTubePlaylist;
  }

  // Fields left out keep their current value; `description: ""` clears it.
  async updateYouTubePlaylist(
    id: string,
    playlistId: string,
    options: {
      title?: string;
      description?: string;
      privacyStatus?: YouTubePrivacy;
      profileGroupId?: string;
      idempotencyKey?: string;
    } = {},
  ): Promise<YouTubePlaylist> {
    const json: Record<string, unknown> = { playlist_id: playlistId };
    if (options.title != null) json.title = options.title;
    if (options.description != null) json.description = options.description;
    if (options.privacyStatus != null)
      json.privacy_status = options.privacyStatus;

    return (await this.client.request(
      "PATCH",
      `/profiles/${id}/youtube/update_playlist`,
      {
        json,
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as YouTubePlaylist;
  }

  // The videos in the playlist are not deleted.
  async deleteYouTubePlaylist(
    id: string,
    playlistId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<YouTubePlaylistDeleted> {
    return (await this.client.request(
      "DELETE",
      `/profiles/${id}/youtube/delete_playlist`,
      {
        params: { playlist_id: playlistId },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as YouTubePlaylistDeleted;
  }

  // Facebook only. `pageId` is the placement id from `placements()`.
  async facebookPage(
    id: string,
    pageId: string,
    options: { fields?: string; profileGroupId?: string } = {},
  ): Promise<Record<string, unknown>> {
    const params: Record<string, string> = { page_id: pageId };
    if (options.fields) params.fields = options.fields;

    return (await this.client.request("GET", `/profiles/${id}/facebook/page`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as Record<string, unknown>;
  }

  // Update the Page's about / contact fields, e.g. `about` (255 characters or
  // fewer), `description`, `website`, `phone`, `emails`.
  async updateFacebookPage(
    id: string,
    pageId: string,
    fields: Record<string, unknown>,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Record<string, unknown>> {
    return (await this.client.request(
      "PATCH",
      `/profiles/${id}/facebook/update_page`,
      {
        json: { ...fields, page_id: pageId },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as Record<string, unknown>;
  }

  // Move the profile (with its placements) to another profile group.
  async assignToGroup(
    id: string,
    targetProfileGroupId: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<Profile> {
    return (await this.client.request(
      "PATCH",
      `/profiles/${id}/assign_to_group`,
      {
        json: { target_profile_group_id: targetProfileGroupId },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as Profile;
  }

  async assignPlacementToGroup(
    id: string,
    params: { placementId: string; targetProfileGroupId: string },
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<AssignedPlacement> {
    return (await this.client.request(
      "PATCH",
      `/profiles/${id}/assign_placement_to_group`,
      {
        json: {
          placement_id: params.placementId,
          target_profile_group_id: params.targetProfileGroupId,
        },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as AssignedPlacement;
  }

  // Walks the profile's feed backwards from the newest post until it reaches
  // `from` or the platform stops returning posts. Runs in the background —
  // poll `postSync()` with the returned id for progress. Only one backfill
  // runs per profile; starting a second throws a `ConflictError` carrying the
  // running one's `profile_sync_id`.
  async backfillPosts(
    id: string,
    params: { from: string },
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<PostSync> {
    return (await this.client.request(
      "POST",
      `/profiles/${id}/backfill_posts`,
      {
        json: { from: params.from },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as PostSync;
  }

  // Post sync runs for a profile, newest first. Runs are kept for 30 days.
  async postSyncs(
    id: string,
    options: {
      trigger?: PostSyncTrigger;
      status?: PostSyncStatus;
      page?: number;
      perPage?: number;
      profileGroupId?: string;
    } = {},
  ): Promise<PaginatedResponse<PostSync>> {
    const params: Record<string, string> = {};
    if (options.trigger) params.trigger = options.trigger;
    if (options.status) params.status = options.status;
    if (options.page != null) params.page = String(options.page);
    if (options.perPage != null) params.per_page = String(options.perPage);

    return (await this.client.request("GET", `/profiles/${id}/post_syncs`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<PostSync>;
  }

  // A single run — poll this to follow a backfill to completion. The run is
  // finished when `status` is `completed` or `failed`.
  async postSync(
    id: string,
    postSyncId: string,
    options: { profileGroupId?: string } = {},
  ): Promise<PostSync> {
    return (await this.client.request(
      "GET",
      `/profiles/${id}/post_syncs/${postSyncId}`,
      { profileGroupId: options.profileGroupId },
    )) as PostSync;
  }

  // Imports DM history back to `from`. Like `backfillPosts()`, runs in the
  // background and only one runs per profile.
  async backfillChats(
    id: string,
    params: { from: string },
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<ChatSync> {
    return (await this.client.request(
      "POST",
      `/profiles/${id}/backfill_chats`,
      {
        json: { from: params.from },
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as ChatSync;
  }

  async chatSyncs(
    id: string,
    options: {
      trigger?: PostSyncTrigger;
      status?: PostSyncStatus;
      page?: number;
      perPage?: number;
      profileGroupId?: string;
    } = {},
  ): Promise<PaginatedResponse<ChatSync>> {
    const params: Record<string, string> = {};
    if (options.trigger) params.trigger = options.trigger;
    if (options.status) params.status = options.status;
    if (options.page != null) params.page = String(options.page);
    if (options.perPage != null) params.per_page = String(options.perPage);

    return (await this.client.request("GET", `/profiles/${id}/chat_syncs`, {
      params,
      profileGroupId: options.profileGroupId,
    })) as PaginatedResponse<ChatSync>;
  }

  async chatSync(
    id: string,
    chatSyncId: string,
    options: { profileGroupId?: string } = {},
  ): Promise<ChatSync> {
    return (await this.client.request(
      "GET",
      `/profiles/${id}/chat_syncs/${chatSyncId}`,
      { profileGroupId: options.profileGroupId },
    )) as ChatSync;
  }

  // Ice breakers are supported for Instagram profiles only.
  async iceBreakers(
    id: string,
    options: { profileGroupId?: string } = {},
  ): Promise<IceBreakersResponse> {
    return (await this.client.request("GET", `/profiles/${id}/ice_breakers`, {
      profileGroupId: options.profileGroupId,
    })) as IceBreakersResponse;
  }

  async setIceBreakers(
    id: string,
    iceBreakers: IceBreaker[],
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<SuccessResponse> {
    return (await this.client.request("POST", `/profiles/${id}/ice_breakers`, {
      json: { ice_breakers: iceBreakers },
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as SuccessResponse;
  }

  async deleteIceBreakers(
    id: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<SuccessResponse> {
    return (await this.client.request(
      "DELETE",
      `/profiles/${id}/ice_breakers`,
      {
        profileGroupId: options.profileGroupId,
        idempotencyKey: options.idempotencyKey,
      },
    )) as SuccessResponse;
  }

  async delete(
    id: string,
    options: { profileGroupId?: string; idempotencyKey?: string } = {},
  ): Promise<SuccessResponse> {
    return (await this.client.request("DELETE", `/profiles/${id}`, {
      profileGroupId: options.profileGroupId,
      idempotencyKey: options.idempotencyKey,
    })) as SuccessResponse;
  }
}
