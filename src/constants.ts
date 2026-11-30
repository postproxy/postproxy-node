export const BASE_URL = "https://api.postproxy.dev";

export const VERSION = "1.16.0";

export type Platform =
  | "facebook"
  | "instagram"
  | "tiktok"
  | "linkedin"
  | "youtube"
  | "twitter"
  | "threads"
  | "pinterest"
  | "bluesky"
  | "telegram"
  | "google_business"
  | "whatsapp"
  // Ads connections are profiles of their own; they can't be posted to.
  | "meta_ads"
  | "google_ads"
  | "linkedin_ads"
  | "pinterest_ads"
  | "tiktok_ads";

export type ProfileStatus = "active" | "expired" | "inactive";

export type PostStatus =
  | "pending"
  | "draft"
  | "processing"
  | "processed"
  | "scheduled"
  | "media_processing_failed";

export type MediaStatus = "pending" | "processed" | "failed";

export type PlatformPostStatus =
  | "pending"
  | "processing"
  | "published"
  | "failed"
  | "deleted";

export type InstagramFormat = "post" | "reel" | "story";
export type FacebookFormat = "post" | "story" | "reel";
export type TikTokFormat = "video" | "image";
export type LinkedInFormat = "post" | "poll";
export type YouTubeFormat = "post";
export type PinterestFormat = "pin";
export type ThreadsFormat = "post";
export type TwitterFormat = "post" | "poll";
export type BlueskyFormat = "post";
export type TelegramFormat = "post";

export type TikTokPrivacy =
  | "PUBLIC_TO_EVERYONE"
  | "MUTUAL_FOLLOW_FRIENDS"
  | "FOLLOWER_OF_CREATOR"
  | "SELF_ONLY";

export type YouTubePrivacy = "public" | "unlisted" | "private";

export type TelegramParseMode = "HTML" | "MarkdownV2";

export type MessageDirection = "inbound" | "outbound";

export type PostSyncTrigger = "connect" | "scheduled" | "backfill";

export type PostSyncStatus = "pending" | "running" | "completed" | "failed";

export type InstagramTrialStrategy = "MANUAL" | "SS_PERFORMANCE";

export type InstagramAudioType = "music" | "original_sound";

export type PinterestBoardPrivacy = "PUBLIC" | "PROTECTED";

// Facebook and Instagram profiles connect through Facebook login; WhatsApp
// through the Cloud API or the WhatsApp Business app.
export type ConnectionOnboarding =
  | "instagram"
  | "facebook"
  | "api"
  | "business_app";

export type DailyStatsAttribution = "received" | "publish";

export type ProfileInactiveReason = "network_taken";

export type MessageStatus =
  | "pending"
  | "published"
  | "failed_waiting_for_retry"
  | "failed"
  | "received";

// Ads profiles connect per network; an ad account belongs to one of them.
export type AdPlatform =
  | "meta_ads"
  | "google_ads"
  | "linkedin_ads"
  | "pinterest_ads"
  | "tiktok_ads";

export type AdKind = "campaign" | "ad_set" | "ad";

// Normalized delivery status, the same across networks.
export type AdDeliveryStatus =
  | "active"
  | "pending_review"
  | "paused"
  | "rejected"
  | "error"
  | "completed"
  | "archived"
  | "deleted";

// What you can set on create and in bulk status updates. Updates also take
// "archived" on Meta, LinkedIn and Pinterest.
export type AdWriteStatus = "active" | "paused";

export type AdAccountStatus = "active" | "restricted" | "disabled" | "closed";

export type AdAccountHealthStatus = "ok" | "attention" | "blocked";

export type AdType = "boost" | "standalone";

// List filter: everything, or only what was created through Postproxy.
export type AdSource = "all" | "postproxy";

export type AdSort = "newest" | "oldest" | "spend_desc" | "spend_asc";

export type AdTreeDepth = "campaign" | "ad_set" | "ad";

export type AdInsightsLevel = "account" | "campaign" | "ad_set" | "ad";

export type AdReviewStatus =
  | "pending"
  | "approved"
  | "approved_limited"
  | "rejected";

export type AdBudgetType = "daily" | "lifetime";

export type AdBudgetLevel = "ad_set" | "campaign";

export type AdKeywordMatchType = "exact" | "phrase" | "broad";

export type TikTokMusicDateRange = "1DAY" | "7DAY" | "30DAY";

export const WEBHOOK_EVENT_TYPES = [
  "post.processed",
  "post.imported",
  "platform_post.published",
  "platform_post.failed",
  "platform_post.failed_waiting_for_retry",
  "platform_post.edited",
  "platform_post.edit_failed",
  "platform_post.insights",
  "profile.connected",
  "profile.disconnected",
  "profile.stats",
  "profile.placements_synced",
  "placement.orphaned",
  "placement.restored",
  "media.failed",
  "comment.created",
  "comment.failed",
  "comment.failed_waiting_for_retry",
  "comment.delivery_unconfirmed",
  "comment.edited",
  "comment.edit_failed",
  "profile_comment.created",
  "profile_comment.failed",
  "profile_comment.failed_waiting_for_retry",
  "profile_comment.edited",
  "profile_comment.deleted",
  "message.received",
  "message.sent",
  "message.delivered",
  "message.read",
  "message.edited",
  "message.deleted",
  "message.failed_waiting_for_retry",
  "message.failed",
  "reaction.received",
  "referral.received",
  "chat.thread_control_changed",
  "chat.thread_control_requested",
  "message_template.status_updated",
  "message_template.category_updated",
  "placement.name_status_updated",
  "placement.quality_updated",
  "whatsapp.automatic_event",
  "ad.created",
  "ad.updated",
  "ad.status_changed",
  "ad.approved",
  "ad.rejected",
  "ad.delivery_issue",
  "ad.deleted",
  "campaign.created",
  "campaign.updated",
  "campaign.status_changed",
  "ad_set.created",
  "ad_set.updated",
  "ad_set.status_changed",
  "ad_account.status_changed",
  "ad_account.synced",
  "ad_account.sync_failed",
  "ad_account.spend_synced",
] as const;

export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];
