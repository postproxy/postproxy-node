import type {
  Platform,
  ProfileStatus,
  PostStatus,
  PlatformPostStatus,
  MediaStatus,
  InstagramFormat,
  FacebookFormat,
  TikTokFormat,
  LinkedInFormat,
  YouTubeFormat,
  PinterestFormat,
  ThreadsFormat,
  TwitterFormat,
  BlueskyFormat,
  TelegramFormat,
  TikTokPrivacy,
  YouTubePrivacy,
  TelegramParseMode,
  MessageDirection,
  MessageStatus,
  PostSyncTrigger,
  PostSyncStatus,
  WebhookEventType,
  InstagramTrialStrategy,
  DailyStatsAttribution,
  ProfileInactiveReason,
  AdPlatform,
  AdKind,
  AdDeliveryStatus,
  AdAccountStatus,
  AdAccountHealthStatus,
  AdType,
  AdReviewStatus,
  AdInsightsLevel,
  AdKeywordMatchType,
} from "./constants";

// --- Response Models ---

export interface Profile {
  id: string;
  name: string;
  username: string | null;
  status: ProfileStatus;
  // Why an `inactive` profile was deactivated; `network_taken` means the same
  // account was connected elsewhere.
  inactive_reason: ProfileInactiveReason | null;
  platform: Platform;
  // The account's id on the platform.
  platform_id: string | null;
  profile_group_id: string;
  expires_at: string | null;
  post_count: number;
  avatar_url: string | null;
  platform_url: string | null;
  placements_sync_status: string | null;
}

export interface ProfileGroup {
  id: string;
  name: string;
  profiles_count: number;
}

export interface Placement {
  id: string;
  name: string;
  avatar_url?: string | null;
  metadata?: Record<string, unknown> | null;
}

// Account-level placement, returned by `placements.list()`. A placement (a
// Facebook Page, LinkedIn organization, WhatsApp number, ...) can be reachable
// through several connected profiles; one of them is active.
export interface AccountPlacementProfile {
  id: string;
  name: string;
  connected: boolean;
}

export interface AccountPlacement {
  id: string;
  platform: Platform;
  external_id: string;
  name: string;
  avatar_url: string | null;
  status: string;
  active_profile: AccountPlacementProfile;
  linked_profiles: AccountPlacementProfile[];
}

export interface ApiKey {
  id: string;
  name: string;
  profile_group_id: string | null;
  sandbox: boolean;
  // Only returned by `apiKeys.create()` — store it, it can't be read again.
  token?: string;
  created_at: string;
}

export interface AssignedPlacement {
  id: string;
  name: string;
  metadata: Record<string, unknown> | null;
  profile_group_id: string;
}

export interface IceBreaker {
  question: string;
  payload: string;
  [key: string]: unknown;
}

export interface IceBreakersResponse {
  ice_breakers: IceBreaker[];
}

export interface Insights {
  impressions: number | null;
  on: string | null;
}

export interface ErrorDetails {
  platform_error_code: string | null;
  platform_error_subcode: string | null;
  platform_error_message: string | null;
  postproxy_note: string | null;
}

// A file PostProxy generated for one platform, e.g. a TikTok cover.
export interface PlatformAttachment {
  id: string;
  type: string;
  status: string;
  content_type: string | null;
  url: string | null;
}

export interface PlatformResult {
  platform: Platform;
  profile_id: string;
  profile_name: string;
  status: PlatformPostStatus;
  permalink: string | null;
  params: Record<string, unknown> | null;
  error: string | null;
  error_details: ErrorDetails | null;
  attempted_at: string | null;
  insights: Insights | null;
  attachments?: PlatformAttachment[];
}

export interface MediaPlatformError {
  platform: Platform;
  status: PlatformPostStatus;
  error: string | null;
  error_details: ErrorDetails | null;
}

export interface Media {
  id: string;
  status: MediaStatus;
  error_message: string | null;
  content_type: string;
  source_url: string | null;
  url: string | null;
  platforms?: MediaPlatformError[];
}

export interface ThreadChild {
  id: string;
  body: string;
  media: Media[];
  // Each thread item is delivered separately; this shows whether it went out.
  platforms: PlatformResult[];
}

export interface ThreadChildInput {
  body: string;
  media?: string[];
  mediaFiles?: string[];
}

export interface Post {
  id: string;
  body: string;
  status: PostStatus;
  scheduled_at: string | null;
  created_at: string;
  draft?: boolean;
  source?: "postproxy" | "imported";
  queue_id?: string | null;
  queue_priority?: string | null;
  media: Media[];
  platforms: PlatformResult[];
  thread: ThreadChild[];
}

// --- Queue Models ---

export interface Timeslot {
  id: number;
  day: number;
  time: string;
}

export interface Queue {
  id: string;
  name: string;
  description: string | null;
  timezone: string;
  enabled: boolean;
  jitter: number;
  profile_group_id: string;
  timeslots: Timeslot[];
  posts_count: number;
}

export interface NextSlotResponse {
  next_slot: string;
}

export interface ListResponse<T> {
  data: T[];
}

export interface PaginatedResponse<T> extends ListResponse<T> {
  total: number;
  page: number;
  per_page: number;
}

export interface DeleteResponse {
  deleted: boolean;
}

export interface DeletingPlatform {
  post_profile_id: string;
  platform: Platform;
}

export interface DeleteOnPlatformResponse {
  success: boolean;
  deleting: DeletingPlatform[];
}

export interface SuccessResponse {
  success: boolean;
}

// --- Connection Models ---

export interface OAuthConnectionResponse {
  url: string;
  success: boolean;
}

export interface SyncProfile {
  id: string;
  network: Platform;
  name: string;
  external_username: string | null;
}

export interface BlueskyConnectionResponse {
  success: boolean;
  profile: SyncProfile;
}

export interface TelegramConnectionResponse {
  success: boolean;
  profile: SyncProfile;
  next_step?: string;
}

// Generic shape returned by initializeConnection — caller narrows by `platform`.
export type ConnectionResponse =
  | OAuthConnectionResponse
  | BlueskyConnectionResponse
  | TelegramConnectionResponse;

// --- Stats Models ---

export interface StatsRecord {
  stats: Record<string, number | string | null>;
  // Every metric under its original platform name, e.g. `views` for Instagram
  // or `impression_count` for Twitter/X.
  raw_stats: Record<string, unknown>;
  recorded_at: string;
}

export interface PlatformStats {
  profile_id: string;
  platform: Platform;
  records: StatsRecord[];
}

export interface PostStats {
  platforms: PlatformStats[];
}

export interface StatsResponse {
  data: Record<string, PostStats>;
}

export interface ProfileStats {
  profile_id: string;
  platform: Platform;
  placement_id: string | null;
  records: StatsRecord[];
}

export interface ProfileStatsResponse {
  data: ProfileStats;
}

export interface DailyStatsRecord {
  date: string;
  platform_stats: Record<string, unknown> | null;
  // Normalized metrics (e.g. `impressions`, `viewers`) appear as top-level keys.
  [metric: string]: unknown;
}

export interface DailyStats {
  profile_id: string;
  platform: Platform;
  placement_id: string | null;
  attribution: DailyStatsAttribution;
  from: string;
  to: string;
  data_timezone: string | null;
  records: DailyStatsRecord[];
  // Describes each metric in `records`.
  metrics: Record<string, unknown>;
}

export interface DailyStatsResponse {
  data: DailyStats;
}

export interface FollowerHistoryRecord {
  date: string;
  followers_gained: number | null;
  followers_lost: number | null;
  followers_change: number | null;
  followers_total: number | null;
}

export interface FollowerHistory {
  profile_id: string;
  platform: Platform;
  placement_id: string | null;
  from: string;
  to: string;
  records: FollowerHistoryRecord[];
}

export interface FollowerHistoryResponse {
  data: FollowerHistory;
}

// Instagram only. Cached for a short while server-side.
export interface ParticipantStatus {
  is_verified_user?: boolean;
  is_user_follow_business?: boolean;
  is_business_follow_user?: boolean;
  fetched_at: string;
  [key: string]: unknown;
}

// LinkedIn only: turns a company page URL (or its vanity name) into a URN you
// can @-mention in a post body.
export interface ResolvedMention {
  urn: string;
  type: "organization";
  name: string;
  vanity_name: string;
}

// --- Comment Models ---

export interface ProfileComment {
  id: string;
  external_id: string;
  parent_external_id: string | null;
  placement_id: string;
  body: string;
  status: string;
  author_username: string | null;
  author_avatar_url: string | null;
  platform_data: Record<string, unknown> | null;
  posted_at: string;
  created_at: string;
  replies: ProfileComment[];
}

// Shared by both Comment.attachments and Message.attachments.
export interface Attachment {
  id: string;
  // e.g. "image", "video", "audio", "file", "ig_story" (a shared Instagram
  // story; `external_id` is the story's media id) or "share".
  type: string;
  url: string | null;
  status: MediaStatus;
  external_id: string | null;
}

export interface Comment {
  id: string;
  external_id: string | null;
  body: string;
  status: string;
  author_username: string | null;
  author_avatar_url: string | null;
  author_external_id: string | null;
  metadata: Record<string, unknown> | null;
  parent_external_id: string | null;
  like_count: number;
  is_hidden: boolean;
  permalink: string | null;
  platform_data: Record<string, unknown> | null;
  attachments: Attachment[];
  external_edited_at: string | null;
  posted_at: string | null;
  created_at: string;
  replies: Comment[];
}

// Returned by `comments.listAll()`. Flat: replies are their own entries linked
// to their parent by `parent_external_id` rather than nested under `replies`.
export interface BulkComment {
  post_id: string;
  profile_id: string;
  platform: Platform;
  id: string;
  external_id: string | null;
  body: string;
  status: string;
  author_username: string | null;
  author_avatar_url: string | null;
  author_external_id: string | null;
  metadata: Record<string, unknown> | null;
  parent_external_id: string | null;
  like_count: number;
  is_hidden: boolean;
  permalink: string | null;
  platform_data: Record<string, unknown> | null;
  attachments: Attachment[];
  external_edited_at: string | null;
  posted_at: string | null;
  created_at: string;
}

export interface AcceptedResponse {
  accepted: boolean;
}

// --- Post Sync Models ---

export interface PostSync {
  id: string;
  profile_id: string;
  placement_id: string | null;
  kind: string;
  trigger: PostSyncTrigger;
  status: PostSyncStatus;
  started_at: string | null;
  completed_at: string | null;
  posts_seen: number;
  // Posts that were new and got created — lower than `posts_seen` whenever the
  // run re-read posts you already have.
  posts_imported: number;
  backfill_from: string | null;
  // Publish date of the oldest post the run reached.
  oldest_posted_at: string | null;
  error: string | null;
  created_at: string;
}

// A chat (DM) sync run, started by `profiles.backfillChats()` or on connect.
export interface ChatSync {
  id: string;
  profile_id: string;
  placement_id: string | null;
  kind: string;
  trigger: PostSyncTrigger;
  status: PostSyncStatus;
  started_at: string | null;
  completed_at: string | null;
  chats_seen: number;
  messages_imported: number;
  backfill_from: string | null;
  oldest_updated_at: string | null;
  error: string | null;
  created_at: string;
}

// --- Direct Message Models ---

export interface Reaction {
  sender_external_id: string;
  emoji: string | null;
  reaction: string | null;
  at: string | null;
}

export interface Chat {
  id: string;
  profile_id: string;
  platform: Platform;
  // The page / phone number the chat runs through.
  external_placement_id: string | null;
  // WhatsApp group chat.
  group: boolean;
  participant_external_id: string;
  participant_username: string | null;
  participant_name: string | null;
  participant_avatar_url: string | null;
  external_conversation_id: string | null;
  last_inbound_at: string | null;
  last_outbound_at: string | null;
  last_message_at: string | null;
  // Facebook and Instagram chats carry `thread_control` here once known
  // (`owner_app_id`, `expires_at`, `updated_at`).
  metadata: Record<string, unknown> | null;
  // Bluesky-only; absent for other platforms.
  archived?: boolean;
  // WhatsApp-only: whether the 24-hour customer service window is open. When
  // it's closed only a template can be sent.
  within_messaging_window?: boolean;
  created_at: string;
}

// A tappable chip rendered above the participant's composer, gone once tapped.
// Facebook and Instagram only. Up to 13 per send.
export interface QuickReply {
  // Only "text" is accepted. Optional on send; always present on responses.
  content_type?: string;
  // 20 characters or fewer.
  title: string;
  // 1000 characters or fewer. Comes back on the tap as `tapped_action.payload`.
  payload: string;
}

// A button attached to the message itself, delivered as a Meta generic
// template. Facebook and Instagram only. Up to 3 per send.
//
// `url` is required when `type` is "web_url" and must be https; `payload` is
// required when `type` is "postback". Left as a plain string rather than a
// union so a new Meta button type needs no SDK release.
export interface MessageButton {
  type: string;
  // 20 characters or fewer.
  title: string;
  url?: string;
  payload?: string;
}

export interface CardDefaultAction {
  type: string;
  url: string;
}

// One card of a horizontally scrolling carousel. Facebook and Instagram only;
// up to 10 per send. `title` plus at least one other field is required.
export interface MessageElement {
  // 80 characters or fewer.
  title: string;
  subtitle?: string;
  image_url?: string;
  default_action?: CardDefaultAction;
  // Up to 3.
  buttons?: MessageButton[];
}

// WhatsApp template send. Address the template by `id` (PostProxy or Meta id)
// or by `name` (+ `language` when it exists in several).
export interface TemplateButtonParam {
  index: number;
  sub_type: "url" | "copy_code" | "flow" | "quick_reply" | "voice_call";
  [key: string]: unknown;
}

export interface MessageTemplateInput {
  id?: string;
  name?: string;
  language?: string;
  // Positional values: header, then body, then dynamic URL buttons.
  variables?: string[];
  button_params?: TemplateButtonParam[];
  // `{ link }` or `{ id }` for an image / video / document header.
  header_media?: { link?: string; id?: string };
  header_location?: MessageLocation;
}

export interface MessageLocation {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

export interface MessageTemplateRef {
  id: string;
  external_id: string | null;
  name: string;
  language: string;
  variables: string[] | null;
}

// Fills in the rest of the generic-template element that carries `buttons`,
// for a richer product-style card. Requires `buttons`.
export interface MessageCard {
  // 80 characters or fewer.
  subtitle?: string;
  image_url?: string;
  default_action?: CardDefaultAction;
}

// Set on inbound messages created by a tap on an interactive element you sent.
// Derived from `platform_data`, so it also resolves for taps ingested before
// PostProxy exposed this field. `callback_query` is Telegram, so this is not
// Meta-only even though `quick_replies` / `buttons` are.
export type TappedActionKind = "quick_reply" | "postback" | "callback_query";

export interface TappedAction {
  kind: TappedActionKind;
  // The payload you set on the quick reply, button, or ice breaker.
  payload: string;
  // The label the participant tapped.
  title: string | null;
}

export interface Message {
  id: string;
  chat_id: string;
  external_id: string | null;
  direction: MessageDirection;
  body: string | null;
  status: MessageStatus;
  tag: string | null;
  external_comment_id: string | null;
  error_message: string | null;
  error_details?: ErrorDetails;
  platform_data: Record<string, unknown> | null;
  external_posted_at: string | null;
  external_delivered_at: string | null;
  external_read_at: string | null;
  external_edited_at: string | null;
  reply_to_external_id: string | null;
  reply_markup: Record<string, unknown> | null;
  quick_replies: QuickReply[] | null;
  buttons: MessageButton[] | null;
  card: MessageCard | null;
  elements: MessageElement[] | null;
  tapped_action: TappedAction | null;
  story_reply: Record<string, unknown> | null;
  // WhatsApp-only payloads.
  interactive: Record<string, unknown> | null;
  location: MessageLocation | null;
  contacts: Record<string, unknown>[] | null;
  template?: MessageTemplateRef;
  external_deleted_at: string | null;
  reactions: Reaction[];
  attachments: Attachment[];
  is_unsupported: boolean;
  created_at: string;
}

// --- Webhook Models ---

export interface Webhook {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
  description: string | null;
  secret?: string;
  created_at: string;
  updated_at: string;
}

export interface WebhookDelivery {
  id: string;
  event_id: string;
  event_type: string;
  response_status: number | null;
  attempt_number: number;
  success: boolean;
  attempted_at: string;
  created_at: string;
}

// --- Webhook Event Payloads ---

export interface PostProcessedData {
  id: string;
  body: string;
  status: PostStatus;
  scheduled_at: string | null;
  created_at: string;
  platforms: {
    id: string;
    platform: Platform;
    name: string;
    // External page / organization / board / location / channel id; null
    // when the post goes to the profile itself.
    placement_id?: string | null;
  }[];
}

export interface PostImportedData {
  id: string;
  body: string;
  source: "imported";
  posted_at: string | null;
  created_at: string;
  platform: Platform;
  profile: { id: string; name: string; platform: Platform };
  platform_post_id: string;
  public_id: string | null;
  placement_id?: string | null;
}

export interface PlatformPostData {
  id: string;
  post_id: string;
  platform: Platform;
  profile_id: string;
  profile_name: string;
  status: PlatformPostStatus;
  error: string | null;
  error_details: ErrorDetails | null;
  platform_id: string | null;
  placement_id?: string | null;
}

export interface PlatformPostInsightsData extends PlatformPostData {
  insights: Record<string, number | string | null>;
}

export interface ProfileEventData {
  id: string;
  name: string;
  platform: Platform;
  profile_group_id: string;
  status: "active" | "disconnected";
  uid: string;
  platform_id: string;
  username: string | null;
  // On `profile.disconnected`: whether a user disconnected it or PostProxy did.
  origin?: "user" | "automated";
  // On `profile.disconnected` with `origin: "automated"`: why PostProxy
  // deactivated it, e.g. "Twitter access revoked".
  error?: string;
  // Raw platform error behind the disconnect, when available.
  error_details?: Partial<ErrorDetails> | null;
}

export interface PlacementEventData {
  // The placement's id on the platform (page id, phone number id, ...).
  id: string;
  name: string;
  platform: Platform;
  profile_group_id: string | null;
  profile_id: string;
  profile_name: string;
  metadata: Record<string, unknown>;
  // `placement.name_status_updated` adds `decision`, `requested_name`,
  // `rejection_reason`; `placement.quality_updated` adds `event`,
  // `current_limit`, `old_limit`.
  [key: string]: unknown;
}

export interface PlacementsSyncedData extends ProfileEventData {
  placements_sync_status: string | null;
  placements: PlacementEventData[];
}

export interface ProfileStatsData {
  profile_id: string;
  platform: Platform;
  placement_id: string | null;
  stats: Record<string, number | string | null>;
  recorded_at: string;
}

export interface MediaFailedData {
  id: string;
  post_id: string;
  content_type: string;
  status: "failed";
  error_message: string;
}

export interface CommentCreatedData {
  id: string;
  post_id: string;
  platform_post_id: string;
  platform: Platform;
  external_id: string | null;
  parent_external_id: string | null;
  body: string;
  status: string;
  author_external_id: string | null;
  author_name: string | null;
  author_username: string | null;
  author_avatar_url: string | null;
  like_count: number;
  reply_count: number;
  is_hidden: boolean;
  permalink: string | null;
  platform_data: Record<string, unknown> | null;
  profile_id?: string;
  error?: string | null;
  error_details?: ErrorDetails | null;
  external_edited_at?: string | null;
  posted_at: string | null;
  created_at: string;
}

export interface MessageEventData {
  message: Message;
}

export interface ReactionEventData {
  message: Message;
  sender_external_id: string;
  action: "react" | "unreact";
  reaction: string | null;
  emoji: string | null;
  occurred_at: string | null;
}

export interface WebhookChatData {
  id: string;
  profile_id: string;
  platform: Platform;
  external_placement_id: string | null;
  group: boolean;
  participant_external_id: string;
  participant_username: string | null;
  participant_name: string | null;
  last_inbound_at: string | null;
  last_outbound_at: string | null;
  last_message_at: string | null;
}

export interface ReferralEventData {
  chat: WebhookChatData;
  ref?: string;
  source?: string;
  type?: string;
  // WhatsApp click-to-WhatsApp ad click id.
  ctwa_clid?: string;
  occurred_at?: string;
}

// Another Meta app passed or took a Facebook / Instagram conversation.
export interface ThreadControlChangedEventData {
  chat: WebhookChatData;
  // Absent when the conversation was idle.
  previous_owner_app_id?: string | null;
  new_owner_app_id: string | null;
  metadata?: string | null;
  occurred_at?: string;
}

// Another Meta app asked PostProxy to pass a conversation.
export interface ThreadControlRequestedEventData {
  chat: WebhookChatData;
  requested_owner_app_id: string | null;
  metadata?: string | null;
  occurred_at?: string;
}

export interface MessageTemplateEventData {
  id: string;
  external_id: string | null;
  profile_id: string;
  platform: "whatsapp";
  name: string;
  language: string;
  category: string;
  status: string;
  rejected_reason: string | null;
  quality_score: string | null;
}

export interface WhatsAppAutomaticEventData {
  profile_id: string;
  chat_id: string | null;
  participant_external_id: string | null;
  external_message_id: string | null;
  event_name: string | null;
  ctwa_clid: string | null;
  custom_data: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface ProfileCommentCreatedData {
  id: string;
  profile_id: string;
  platform: Platform;
  placement_id: string | null;
  external_id: string | null;
  parent_external_id: string | null;
  body: string;
  status: string;
  author_username: string | null;
  author_avatar_url: string | null;
  platform_data: Record<string, unknown> | null;
  error?: string | null;
  error_details?: ErrorDetails | null;
  permalink?: string | null;
  posted_at: string | null;
  created_at: string;
}

interface BaseWebhookEvent<T extends WebhookEventType, D> {
  id: string;
  type: T;
  created_at: string;
  data: D;
}

export type WebhookEvent =
  | BaseWebhookEvent<"post.processed", PostProcessedData>
  | BaseWebhookEvent<"post.imported", PostImportedData>
  | BaseWebhookEvent<"platform_post.published", PlatformPostData>
  | BaseWebhookEvent<"platform_post.failed", PlatformPostData>
  | BaseWebhookEvent<"platform_post.failed_waiting_for_retry", PlatformPostData>
  | BaseWebhookEvent<"platform_post.edited", PlatformPostData>
  | BaseWebhookEvent<"platform_post.edit_failed", PlatformPostData>
  | BaseWebhookEvent<"platform_post.insights", PlatformPostInsightsData>
  | BaseWebhookEvent<"profile.connected", ProfileEventData>
  | BaseWebhookEvent<"profile.disconnected", ProfileEventData>
  | BaseWebhookEvent<"profile.stats", ProfileStatsData>
  | BaseWebhookEvent<"profile.placements_synced", PlacementsSyncedData>
  | BaseWebhookEvent<"placement.orphaned", PlacementEventData>
  | BaseWebhookEvent<"placement.restored", PlacementEventData>
  | BaseWebhookEvent<"media.failed", MediaFailedData>
  | BaseWebhookEvent<"comment.created", CommentCreatedData>
  | BaseWebhookEvent<"comment.failed", CommentCreatedData>
  | BaseWebhookEvent<"comment.failed_waiting_for_retry", CommentCreatedData>
  | BaseWebhookEvent<"comment.delivery_unconfirmed", CommentCreatedData>
  | BaseWebhookEvent<"comment.edited", CommentCreatedData>
  | BaseWebhookEvent<"comment.edit_failed", CommentCreatedData>
  | BaseWebhookEvent<"profile_comment.created", ProfileCommentCreatedData>
  | BaseWebhookEvent<"profile_comment.failed", ProfileCommentCreatedData>
  | BaseWebhookEvent<"profile_comment.failed_waiting_for_retry", ProfileCommentCreatedData>
  | BaseWebhookEvent<"profile_comment.edited", ProfileCommentCreatedData>
  | BaseWebhookEvent<"profile_comment.deleted", ProfileCommentCreatedData>
  | BaseWebhookEvent<"message.received", MessageEventData>
  | BaseWebhookEvent<"message.sent", MessageEventData>
  | BaseWebhookEvent<"message.delivered", MessageEventData>
  | BaseWebhookEvent<"message.read", MessageEventData>
  | BaseWebhookEvent<"message.edited", MessageEventData>
  | BaseWebhookEvent<"message.deleted", MessageEventData>
  | BaseWebhookEvent<"message.failed_waiting_for_retry", MessageEventData>
  | BaseWebhookEvent<"message.failed", MessageEventData>
  | BaseWebhookEvent<"reaction.received", ReactionEventData>
  | BaseWebhookEvent<"referral.received", ReferralEventData>
  | BaseWebhookEvent<"chat.thread_control_changed", ThreadControlChangedEventData>
  | BaseWebhookEvent<"chat.thread_control_requested", ThreadControlRequestedEventData>
  | BaseWebhookEvent<"message_template.status_updated", MessageTemplateEventData>
  | BaseWebhookEvent<"message_template.category_updated", MessageTemplateEventData>
  | BaseWebhookEvent<"placement.name_status_updated", PlacementEventData>
  | BaseWebhookEvent<"placement.quality_updated", PlacementEventData>
  | BaseWebhookEvent<"whatsapp.automatic_event", WhatsAppAutomaticEventData>
  | BaseWebhookEvent<"ad.created", AdEventData>
  | BaseWebhookEvent<"ad.updated", AdEventData>
  | BaseWebhookEvent<"ad.status_changed", AdEventData>
  | BaseWebhookEvent<"ad.approved", AdEventData>
  | BaseWebhookEvent<"ad.rejected", AdEventData>
  | BaseWebhookEvent<"ad.delivery_issue", AdEventData>
  | BaseWebhookEvent<"ad.deleted", AdEventData>
  | BaseWebhookEvent<"campaign.created", AdEventData>
  | BaseWebhookEvent<"campaign.updated", AdEventData>
  | BaseWebhookEvent<"campaign.status_changed", AdEventData>
  | BaseWebhookEvent<"ad_set.created", AdEventData>
  | BaseWebhookEvent<"ad_set.updated", AdEventData>
  | BaseWebhookEvent<"ad_set.status_changed", AdEventData>
  | BaseWebhookEvent<"ad_account.status_changed", AdAccountEventData>
  | BaseWebhookEvent<"ad_account.synced", AdAccountEventData>
  | BaseWebhookEvent<"ad_account.sync_failed", AdAccountEventData>
  | BaseWebhookEvent<"ad_account.spend_synced", AdAccountEventData>;

// --- Platform Parameter Models ---

// A single string, or one per media item in order.
export type AltText = string | string[];

export interface FacebookParams {
  format?: FacebookFormat;
  title?: string;
  first_comment?: string;
  page_id?: string;
  // Link post: Facebook renders the preview card. Text-only, no media.
  link?: string;
  alt_text?: AltText;
  // Photo posts only; videos and reels ignore it.
  made_with_ai?: boolean;
  // ISO 3166-1 alpha-2 codes; viewers elsewhere won't see the post.
  countries?: string[];
  // Numeric id of a Facebook Page with an address. Post and reel; ignored on
  // video feed posts.
  location_id?: string | number;
  // Reels only: Facebook Page ids to invite as collaborators.
  collaborators?: string[];
  // Post and reel: DM people who comment one of the keywords.
  comment_dm?: CommentDm | null;
}

// Comment-to-DM automation on a Facebook or Instagram post or reel. Someone
// who comments one of `keywords` gets the message as a private reply.
export interface CommentDm {
  keywords: string[];
  // Required unless `elements` is set.
  text?: string;
  quick_replies?: QuickReply[];
  buttons?: MessageButton[];
  card?: MessageCard;
  elements?: MessageElement[];
  // Also reply publicly under the comment.
  public_reply?: string;
  // 0-3600.
  delay_seconds?: number;
}

// Images require `x` and `y`. Reels and video slides are tagged by username
// only — Instagram ignores coordinates there.
export interface InstagramUserTag {
  username: string;
  x?: number;
  y?: number;
  // Which media item to tag, 0-based. Defaults to 0.
  media_index?: number;
}

export interface InstagramParams {
  format?: InstagramFormat;
  first_comment?: string;
  collaborators?: string[];
  cover_url?: string;
  // Local path to a cover image, uploaded with the post; a base64 data URL
  // (`data:image/jpeg;base64,...`) is also accepted.
  cover_file?: string;
  audio_name?: string;
  // Music or sound id from `profiles.instagramAvailableAudio()`. Profiles
  // connected via Facebook login only.
  audio_id?: string;
  // 1-100, default 100. Facebook-login profiles only.
  audio_volume?: number;
  video_volume?: number;
  // Remove the video's own audio track (reel, story).
  strip_audio?: boolean;
  trial_strategy?: InstagramTrialStrategy;
  thumb_offset?: number;
  user_tags?: InstagramUserTag[];
  alt_text?: AltText;
  made_with_ai?: boolean;
  // Turn comments off on the post, applied right after publishing. Post, reel.
  disable_comment?: boolean;
  // Numeric id of a Facebook Page with an address. Post, reel; not stories.
  location_id?: string;
  // Reels only. `false` publishes to the Reels tab only, not the feed/grid.
  share_to_feed?: boolean;
  // Post and reel: DM people who comment one of the keywords.
  comment_dm?: CommentDm | null;
}

export interface TikTokParams {
  format?: TikTokFormat;
  privacy_status?: TikTokPrivacy;
  photo_cover_index?: number;
  auto_add_music?: boolean;
  made_with_ai?: boolean;
  disable_comment?: boolean;
  disable_duet?: boolean;
  disable_stitch?: boolean;
  brand_content_toggle?: boolean;
  brand_organic_toggle?: boolean;
  // Send to the creator's TikTok inbox as a draft instead of publishing.
  upload_as_draft?: boolean;
  // Custom video cover. Profiles connected before 2026-09-30 must reconnect.
  cover_url?: string;
  // Local path to a cover image, uploaded with the post; a base64 data URL
  // (`data:image/jpeg;base64,...`) is also accepted.
  cover_file?: string;
  // Frame to use as cover, in milliseconds. `cover_url` wins if both are set.
  thumb_offset?: number;
  // Image posts only: 90 characters or fewer.
  title?: string;
  // A `song_clip_id` from `profiles.tiktokTrendingMusic()`. Business login only.
  audio_id?: string;
  // 0-100, default 50. Video only, Business login only.
  audio_volume?: number;
  video_volume?: number;
  // Remove the video's own audio track. Video only.
  strip_audio?: boolean;
}

export interface LinkedInParams {
  format?: LinkedInFormat;
  organization_id?: string;
  // URN of a post to reshare, e.g. "urn:li:share:123".
  reshare_urn?: string;
  alt_text?: AltText;
  // Organization pages only; up to 25 ISO 3166-1 alpha-2 codes.
  countries?: string[];
  /** Required when format is "poll": 140 characters or fewer. */
  poll_question?: string;
  /** Required when format is "poll": 2-4 options, max 30 characters each. */
  poll_options?: string[];
  /** 1, 3, 7 (default) or 14. */
  poll_duration_days?: 1 | 3 | 7 | 14;
  // Title shown above an attached document. Defaults to the file name.
  document_title?: string;
  // Posted right after publishing, as the same author (1,250 characters or
  // fewer). Not on polls; profiles connected before 2026-10-28 must reconnect.
  first_comment?: string;
}

export interface YouTubeParams {
  format?: YouTubeFormat;
  title?: string;
  privacy_status?: YouTubePrivacy;
  cover_url?: string;
  // Local path to a cover image, uploaded with the post; a base64 data URL
  // (`data:image/jpeg;base64,...`) is also accepted.
  cover_file?: string;
  made_for_kids?: boolean;
  tags?: string[];
  category_id?: string;
  contains_synthetic_media?: boolean;
  // Add the video to this playlist, from `profiles.youtubePlaylists()`.
  playlist_id?: string;
}

export interface PinterestParams {
  format?: PinterestFormat;
  title?: string;
  board_id?: string;
  destination_link?: string;
  cover_url?: string;
  // Local path to a cover image, uploaded with the post; a base64 data URL
  // (`data:image/jpeg;base64,...`) is also accepted.
  cover_file?: string;
  thumb_offset?: number;
  alt_text?: AltText;
}

export interface ThreadsParams {
  format?: ThreadsFormat;
  alt_text?: AltText;
  // One tag, 50 characters or fewer, without the leading # — no "." or "&".
  topic_tag?: string;
}

export interface TwitterParams {
  format?: TwitterFormat;
  alt_text?: AltText;
  /** Required when format is "poll": 2-4 options, max 25 characters each. */
  poll_options?: string[];
  /** Required when format is "poll": 5 to 10080 minutes (7 days). */
  poll_duration_minutes?: number;
}

export interface BlueskyParams {
  format?: BlueskyFormat;
  alt_text?: AltText;
}

export interface TelegramParams {
  format?: TelegramFormat;
  chat_id: string;
  parse_mode?: TelegramParseMode;
  disable_link_preview?: boolean;
  disable_notification?: boolean;
}

export interface PlatformParams {
  facebook?: FacebookParams;
  instagram?: InstagramParams;
  tiktok?: TikTokParams;
  linkedin?: LinkedInParams;
  youtube?: YouTubeParams;
  pinterest?: PinterestParams;
  threads?: ThreadsParams;
  twitter?: TwitterParams;
  bluesky?: BlueskyParams;
  telegram?: TelegramParams;
  google_business?: Record<string, unknown>;
}

// A media item: a URL string, or `{ url }`.
export type MediaInput = string | { url: string };

// --- WhatsApp Models ---

export interface WhatsAppTemplate {
  id: string;
  external_id: string | null;
  profile_id: string;
  name: string;
  language: string;
  category: string;
  status: string;
  parameter_format: "POSITIONAL" | "NAMED" | null;
  components: Record<string, unknown>[];
  message_send_ttl_seconds?: number;
  rejected_reason?: string;
  quality_score?: string;
  variable_count: number;
  created_at: string;
  updated_at: string;
}

// --- Instagram Models ---

export interface InstagramAvailableAudioResponse {
  data: Record<string, unknown>[];
  [key: string]: unknown;
}

export interface InstagramCollaborationInvite {
  media_id: string;
  media_owner_username: string | null;
  caption: string | null;
  // Left out by Instagram for videos with copyrighted or licensed audio.
  media_url?: string | null;
}

export interface InstagramCollaborationInvitesResponse {
  collaboration_invites: InstagramCollaborationInvite[];
  // `null` on the last page.
  next_cursor: string | null;
}

export interface InstagramCollaborationInviteResult {
  media_id: string;
  accepted?: boolean;
  declined?: boolean;
}

// --- Pinterest Models ---

export interface PinterestBoardDeleted {
  deleted: boolean;
  board_id: string;
}

// --- YouTube Models ---

export interface YouTubePlaylist {
  id: string;
  title: string;
  description: string;
  privacy_status: YouTubePrivacy;
  item_count: number;
  thumbnail_url: string | null;
  published_at: string;
}

export interface YouTubePlaylistsResponse {
  data: YouTubePlaylist[];
  // `null` on the last page.
  next_page_token: string | null;
}

export interface YouTubePlaylistDeleted {
  deleted: boolean;
  playlist_id: string;
}

// --- Chat Thread Control ---

// Who controls a Facebook / Instagram conversation. Both `null` when idle.
export interface ThreadOwner {
  app_id: string | null;
  expires_at: string | null;
}

// --- Google Business Search Keywords ---

export interface SearchKeyword {
  keyword: string;
  // `null` for low-volume keywords; see `impressions_threshold`.
  impressions: number | null;
  // Upper bound when Google reports no exact count.
  impressions_threshold: number | null;
}

export interface SearchKeywordsMonth {
  // YYYY-MM
  month: string;
  keywords: SearchKeyword[];
}

export interface SearchKeywordsResponse {
  months: SearchKeywordsMonth[];
}

// --- Comment attachments, connections ---

// A public URL or an inline file.
export type CommentMediaInput =
  | string
  | { content_type: string; base64: string };

// WhatsApp only: prefills the business details in Meta's signup.
export interface ConnectionBusiness {
  name?: string;
  email?: string;
  // Full http(s):// URL.
  website?: string;
  // ISO 3166-1 alpha-2.
  country?: string;
}

// --- Facebook Page moderation, reels ---

export interface FacebookReelCollaborator {
  name: string;
  invite_status: "pending" | "accepted" | "declined" | string;
  invitation_link: string | null;
}

export interface FacebookReelCollaboratorsResponse {
  post_id: string;
  collaborators: FacebookReelCollaborator[];
  fetched_at: string;
  cached: boolean;
}

export interface FacebookBlockedUser {
  user_id: string;
  name: string | null;
}

export interface FacebookBlockedUsersResponse {
  blocked_users: FacebookBlockedUser[];
  next_cursor: string | null;
}

export interface FacebookBlockedUserStatus {
  blocked: boolean;
  user_id: string;
  // null when the person isn't blocked.
  name: string | null;
}

export interface FacebookBlockUsersResult {
  succeeded: { user_id: string }[];
  failed: { user_id: string; errors?: string[] }[];
  action: "blocked" | "unblocked";
}

// --- TikTok ---

export interface TikTokCreatorInfo {
  creator_avatar_url: string | null;
  creator_username: string | null;
  creator_nickname: string | null;
  privacy_level_options: TikTokPrivacy[];
  comment_disabled: boolean;
  duet_disabled: boolean;
  stitch_disabled: boolean;
  max_video_post_duration_sec: number;
}

export interface TikTokCreatorInfoResponse {
  data: TikTokCreatorInfo;
}

export interface TikTokSongClip {
  song_clip_id: string;
  duration: number;
  preview_url: string | null;
}

// Field names are TikTok's own.
export interface TikTokTrendingTrack {
  commercial_music_id: string;
  commercial_music_name: string;
  artist: string | null;
  genres: string[];
  // Seconds.
  duration: number;
  rank_position: string;
  thumbnail_url: string | null;
  preview_url: string | null;
  trending_history?: { date: string; rank_position_daily: string }[];
  full_duration_song_clip?: TikTokSongClip | null;
  trending_song_clip?: TikTokSongClip | null;
}

export interface TikTokTrendingMusicResponse {
  data: TikTokTrendingTrack[];
}

// --- Ads ---

// Create, update and boost bodies differ per network, so they are passed
// through with the API's snake_case keys. The keys below are the ones most
// networks share; anything else goes through untouched.
export interface AdParams {
  ad_account_id?: string;
  profile_id?: string;
  campaign_id?: string;
  // Boost: a Postproxy post id, or the network's own post id.
  post_id?: string;
  platform_post_id?: string;
  name?: string;
  ad_name?: string;
  campaign_name?: string;
  ad_set_name?: string;
  status?: "active" | "paused" | "archived";
  goal?: string;
  optimization_goal?: string;
  // A bare number is the amount in the ad account's currency.
  budget?: number | { amount: number; type?: string; level?: string; shared?: boolean };
  bid_strategy?: string;
  bid_amount?: number;
  schedule?: { start?: string; end?: string };
  targeting?: Record<string, unknown>;
  call_to_action?: Record<string, unknown>;
  // Reuse an existing campaign and/or ad set instead of creating new ones.
  attach_to?: { campaign_id?: string; ad_set_id?: string };
  // Network-specific options, keyed by ads platform.
  platforms?: Partial<Record<AdPlatform, Record<string, unknown>>>;
  // Check the request without creating anything. Meta and Google only.
  validate_only?: boolean;
  [key: string]: unknown;
}

export interface AdReviewState {
  status: AdReviewStatus;
  reasons: string[];
  // Google only.
  policy_topics?: { topic: string; type: string }[];
}

export interface AdIssue {
  code: string;
  summary: string;
  message?: string;
}

// Metrics the network reports; keys it doesn't report are absent. Common
// ones: `spend`, `impressions`, `clicks`, `ctr`, `cpc`, `cpm`, `currency`.
export type AdMetrics = Record<string, unknown>;

// A campaign, an ad set or an ad — all three share this shape; `kind` tells
// them apart. Optional keys are absent when the network doesn't provide them,
// and network-specific keys beyond the ones listed pass through.
export interface Ad {
  id: string;
  kind: AdKind;
  platform: AdPlatform;
  platform_id: string | null;
  profile_id: string;
  ad_account_id: string | null;
  platform_ad_account_id: string | null;
  campaign_id: string | null;
  platform_campaign_id: string | null;
  campaign_name: string | null;
  ad_set_id: string | null;
  platform_ad_set_id: string | null;
  ad_set_name: string | null;
  name: string | null;
  status: AdDeliveryStatus;
  // The network's own status string.
  platform_status: string | null;
  configured_status: string | null;
  // "postproxy" when created through Postproxy, "platform" when imported.
  source: "postproxy" | "platform";
  ad_type?: AdType;
  goal?: { type: string; title?: string };
  platform_objective?: string;
  optimization_goal?: string;
  bid_strategy?: string;
  bid_amount?: number;
  budget?: Record<string, unknown>;
  schedule?: { start?: string | null; end?: string | null };
  spend_cap?: number;
  targeting?: Record<string, unknown>;
  // An object on Meta, an array on TikTok.
  placements?: unknown;
  call_to_action?: Record<string, unknown>;
  creative?: Record<string, unknown>;
  review?: AdReviewState;
  preview_link?: string;
  issues?: AdIssue[];
  bidding?: Record<string, unknown>;
  network_settings?: Record<string, unknown>;
  // The boosted post, when there is one.
  post_id: string | null;
  post_profile_id: string | null;
  platform_post_id: string | null;
  // Empty until the first sync with delivery.
  metrics: AdMetrics;
  platform_data?: Record<string, unknown> | null;
  created_at: string | null;
  platform_created_at: string | null;
  updated_at: string | null;
  synced_at: string | null;
  // Set by pause / resume / archive.
  updated?: boolean;
  skipped_reason?: string;
  // Set by `ads.tree()`.
  ad_sets?: Ad[];
  ads?: Ad[];
  // Set by a `validate_only` request instead of the fields above.
  valid?: boolean;
  validated?: string[];
  [key: string]: unknown;
}

// Each network adds its own keys (balance, business, timezone, ...).
export interface AdAccount {
  id: string;
  platform_id: string;
  name: string | null;
  currency: string | null;
  status: AdAccountStatus;
  platform: AdPlatform;
  profile_id: string;
  profile_group_id: string | null;
  timezone?: string | null;
  // "ok", "missing" or "unknown".
  billing_status?: string | null;
  // Whether ads can be created on the account.
  usable?: boolean;
  unusable_reason?: string | null;
  platform_data?: Record<string, unknown> | null;
  synced_at: string | null;
  [key: string]: unknown;
}

export interface AdAccountHealth {
  id: string;
  platform_id: string;
  status: AdAccountHealthStatus;
  ready: boolean;
  // Messages of the failed checks.
  blockers: string[];
  checks: { id: string; ok: boolean; message: string | null }[];
}

// TikTok identity an ad can be published as.
export interface AdIdentity {
  id: string;
  type: string;
  name: string | null;
}

// Lists read straight from the network: not paginated, cached for a few
// seconds (`cached`).
export interface AdLiveList<T> {
  data: T[];
  next_page_token?: string | null;
  cached?: boolean;
  range?: AdDateRange;
}

export interface AdDateRange {
  from: string;
  to: string;
}

export interface AdAnalytics {
  id: string;
  kind: AdKind;
  platform: AdPlatform;
  platform_id: string | null;
  currency: string | null;
  range: AdDateRange;
  summary: AdMetrics;
  // One row per day: `date` plus metrics.
  daily: (AdMetrics & { date: string })[];
  // Rows per requested breakdown, keyed by breakdown name.
  breakdowns: Record<string, AdMetrics[]>;
  unsupported_breakdowns: string[];
  cached: boolean;
}

export interface AdInsights {
  level: AdInsightsLevel;
  platform: AdPlatform;
  ad_account_id: string;
  platform_ad_account_id: string;
  currency: string | null;
  range: AdDateRange;
  totals: AdMetrics;
  // `id` is null for objects Postproxy hasn't imported.
  data: (AdMetrics & {
    id: string | null;
    date: string;
    platform_id: string | null;
  })[];
  unsupported_breakdowns: string[];
  next_page_token: string | null;
  cached: boolean;
}

export interface AdReview {
  id: string;
  platform_id: string | null;
  status: AdDeliveryStatus;
  platform_status: string | null;
  review: AdReviewState | null;
  issues: AdIssue[];
}

export interface AdPreview {
  id: string;
  platform_id: string | null;
  // `body` is iframe HTML; `url` is Pinterest only.
  previews: { format: string; body?: string; url?: string }[];
  cached: boolean;
}

export interface AdDeleteResult {
  deleted: boolean;
  id: string;
  platform_id: string | null;
  status: AdDeliveryStatus;
  // Parents removed along with it because they were left empty.
  removed_parents: { kind: AdKind; id: string; platform_id: string | null }[];
}

export interface CampaignStatusResult {
  id: string;
  ok: boolean;
  updated?: boolean;
  status?: AdDeliveryStatus;
  error?: string;
}

export interface CampaignStatusesResult {
  status: string;
  data: CampaignStatusResult[];
}

// Google only.
export interface CampaignTargeting {
  locations: string[];
  excluded_locations: string[];
  languages: string[];
  devices: { device: string; bid_modifier: number | null }[];
  location_targeting_type: string | null;
  cached?: boolean;
}

export interface AdScheduleEntry {
  // "monday" ... "sunday".
  day: string;
  // "HH:MM", minutes 00/15/30/45.
  start: string;
  end: string;
  // 0.1-10.
  bid_modifier?: number | null;
}

export interface AdScheduleResponse {
  data: AdScheduleEntry[];
  cached?: boolean;
}

export type AdKeywordInput =
  | string
  | { text: string; match_type?: AdKeywordMatchType; bid?: number };

export interface AdKeyword {
  // The network's own id: "<adGroupId>~<criterionId>" on Google.
  id: string;
  text: string;
  match_type: AdKeywordMatchType;
  status: string;
  bid?: number | null;
  quality_score?: number | null;
  // Pinterest: "campaign" or "ad_set".
  level?: string;
  campaign_id?: string | null;
  platform_campaign_id?: string | null;
  ad_set_id?: string | null;
  platform_ad_set_id?: string | null;
  review?: AdReviewState;
  metrics?: AdMetrics;
}

export interface AdNegativeKeyword {
  id: string;
  level?: string;
  text: string;
  match_type: AdKeywordMatchType;
  campaign_id?: string | null;
  platform_campaign_id?: string | null;
  ad_set_id?: string | null;
  platform_ad_set_id?: string | null;
}

// Google returns just the new `id`; Pinterest the full row.
export type AdKeywordCreated = { id: string } & Partial<AdKeyword>;

export interface AdKeywordUpdated {
  id: string;
  updated: boolean;
  status?: string;
  bid?: number;
}

export interface AdKeywordDeleted {
  deleted: boolean;
  id: string;
}

export interface AdSearchTerm {
  term: string;
  status: string;
  campaign_id: string | null;
  platform_campaign_id: string | null;
  ad_set_id: string | null;
  platform_ad_set_id: string | null;
  metrics: AdMetrics;
}

export interface AdKeywordIdea {
  text: string;
  avg_monthly_searches?: number;
  competition?: string;
  competition_index?: number;
  low_bid?: number;
  high_bid?: number;
  // `keywords.historicalMetrics()` only.
  monthly_searches?: { year: number; month: string; searches: number }[];
}

// A targeting option from `ads.searchTargeting()` / `ads.browseTargeting()`.
// Keys beyond `id`, `name` and `type` depend on the network.
export interface AdTargetingOption {
  id: string;
  name: string;
  type: string;
  path?: string[];
  audience_size_lower?: number;
  audience_size_upper?: number;
  country_code?: string;
  region?: string;
  region_id?: string;
  code?: string;
  [key: string]: unknown;
}

export interface DsaRecommendations {
  data: string[];
  count: number;
  cached: boolean;
}

// `ad.*`, `ad_set.*` and `campaign.*` webhooks: the ad object (without
// `platform_data`) plus what changed.
export interface AdEventData extends Ad {
  // `*.updated`: the fields that changed.
  changes?: string[];
  // `*.status_changed`.
  previous_status?: AdDeliveryStatus;
}

// `ad_account.*` webhooks: the ad account (without `platform_data`) plus the
// event's own details.
export interface AdAccountEventData extends Omit<AdAccount, "status"> {
  // "removed" when the account is no longer reachable.
  status: AdAccountStatus | "removed";
  // `ad_account.status_changed`.
  previous_status?: string;
  // `ad_account.synced`: how many objects the first import brought in.
  sync?: { campaigns: number; ad_sets: number; ads: number };
  // `ad_account.sync_failed`.
  error?: {
    category:
      | "token_invalid"
      | "permission_denied"
      | "rate_limited"
      | "sync_error";
    message: string;
  };
  // `ad_account.spend_synced`: the previous UTC day.
  spend?: { date: string; amount: number; currency: string };
}
