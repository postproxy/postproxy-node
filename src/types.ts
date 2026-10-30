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
  platforms: { id: string; platform: Platform; name: string }[];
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
  | BaseWebhookEvent<"whatsapp.automatic_event", WhatsAppAutomaticEventData>;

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
