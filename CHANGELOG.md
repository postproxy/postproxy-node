# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.16.0] - 2026-11-30

### Added

- **Ads (private preview).** `client.ads` manages ads on Meta, Google, LinkedIn, Pinterest and TikTok. Campaigns, ad sets and ads share one object (`Ad`, told apart by `kind`); create, update and boost bodies are passed through with the API's snake_case keys (`AdParams`).
  - `ads.list`, `get`, `create`, `update`, `delete`, `pause`, `resume`, `archive`, `analytics` (`AdAnalytics`), `review` (`AdReview`), `preview` (`AdPreview`), `boostPost`, `tree`, `insights` (`AdInsights`), `searchTargeting`, `browseTargeting` (`AdTargetingOption`) and `dsaRecommendations`.
  - `ads.accounts`: `list`, `get` (`AdAccount`), `health` (`AdAccountHealth`), `identities` (`AdIdentity`).
  - `ads.campaigns`: the same CRUD, status and analytics methods plus `updateStatuses` (`CampaignStatusesResult`), `targeting` / `updateTargeting` (`CampaignTargeting`) and `adSchedule` / `updateAdSchedule` (`AdScheduleEntry`).
  - `ads.adSets`: `list`, `get`, `create`, `update`, `delete`, `pause`, `resume`, `archive`, `analytics`.
  - `ads.keywords`: `list`, `create`, `update`, `delete`, `listNegative`, `createNegative`, `deleteNegative`, `searchTerms`, `generateIdeas`, `historicalMetrics` (`AdKeyword`, `AdNegativeKeyword`, `AdSearchTerm`, `AdKeywordIdea`).
- **Errors:** `NotSupportedError` (501, the network has no equivalent for the request) and `ServiceUnavailableError` (503, with `retryAfter`).
- **Facebook:** `profiles.facebookReelCollaborators(id, postId)` and Page bans — `facebookBlockedUsers(id, pageId, { limit, after })`, `facebookBlockedUserStatus`, `blockFacebookUsers`, `unblockFacebookUsers`.
- **TikTok:** `profiles.tiktokCreatorInfo(id)` and `profiles.tiktokTrendingMusic(id, { genre, dateRange, countryCode })` (Business login).
- **Comment attachments:** `comments.create(postId, profileId, text, { media })` attaches one image (Facebook, Threads) or video (Threads); `text` may be `null` when `media` is sent.
- **Comment-to-DM:** `comment_dm` (`CommentDm`) on Facebook and Instagram params. `posts.update(id, { platforms })` changes it on a published post.
- **Post params:** Facebook `location_id` and (reels) `collaborators`; TikTok `title` (image posts), `audio_id`, `audio_volume`, `video_volume` and `strip_audio`.
- `posts.list({ includeMedia, profileId })`; `profiles.backfillPosts` / `backfillChats` take `placementIds`; `profileGroups.initializeConnection()` takes `business` (`ConnectionBusiness`) for WhatsApp.
- **Webhooks:** `ad.created`, `ad.updated`, `ad.status_changed`, `ad.approved`, `ad.rejected`, `ad.delivery_issue`, `ad.deleted`, the `campaign.*` and `ad_set.*` `created` / `updated` / `status_changed` events (`AdEventData`) and `ad_account.status_changed`, `ad_account.synced`, `ad_account.sync_failed`, `ad_account.spend_synced` (`AdAccountEventData`). Post, imported-post and platform-post payloads gain `placement_id`.
- `Platform` gains `meta_ads`, `google_ads`, `linkedin_ads`, `pinterest_ads` and `tiktok_ads`: ads connections are profiles of their own, so `profiles.list()` and the `profile.*` webhooks can carry them.
- Examples: `boost-post.ts`, `manage-ads.ts`.

### Changed

- `comments.create()`'s `text` is now `string | null`.
- `message.sent` also fires for messages sent from the native apps, and attachments may have the types `ig_story` and `share`.

## [1.15.0] - 2026-10-30

### Added

- **Thread control (Facebook & Instagram).** `chats.passThreadControl(chatId, targetAppId, { metadata })`, `takeThreadControl`, `releaseThreadControl`, `requestThreadControl` (each returns the `Chat`, whose `metadata.thread_control` holds the owner) and `chats.threadOwner()` (`ThreadOwner`: `app_id`, `expires_at`).
- **Instagram collaboration invites** (Facebook login): `profiles.instagramCollaborationInvites(id, { after })`, `acceptInstagramCollaborationInvite`, `declineInstagramCollaborationInvite`.
- **Pinterest boards:** `profiles.createPinterestBoard(id, name, { description, privacy })` returns the new `Placement`; `profiles.deletePinterestBoard(id, boardId)`.
- **YouTube playlists:** `profiles.youtubePlaylists(id, { pageToken })`, `createYouTubePlaylist`, `updateYouTubePlaylist`, `deleteYouTubePlaylist` (`YouTubePlaylist`).
- **Google Business:** `googleBusiness.searchKeywords(profileId, locationId, { fromMonth, toMonth })` (`SearchKeywordsResponse`).
- **Post params:** Instagram `disable_comment`, `location_id` and (reels) `share_to_feed`; LinkedIn `document_title` and `first_comment`; YouTube `playlist_id`.
- **Webhooks:** `profile_comment.edited`, `chat.thread_control_changed` (`ThreadControlChangedEventData`) and `chat.thread_control_requested` (`ThreadControlRequestedEventData`). `profile.disconnected` data gains `error` and `error_details`.

### Changed

- `messages.send({ replyToExternalId })` now also works on Instagram chats.

## [1.14.0] - 2026-10-20

### Added

- **WhatsApp.** `"whatsapp"` joins `Platform`. DMs: `chats.create()` takes `placementId` (the phone number id, required for WhatsApp), and `messages.send()` takes `template` (`MessageTemplateInput`: `id` or `name` + `language`, `variables`, `button_params`, `header_media`, `header_location`), `interactive`, `location`, `contacts`, plus the send options `category`, `linkPreview`, `voiceNote` and `filename`. `Chat` gains `external_placement_id`, `group` and `within_messaging_window`; `Message` gains `template`, `interactive`, `location` and `contacts`.
- **`client.whatsappTemplates`** — `list`, `get`, `create`, `update`, `delete`, `library` for message templates (`WhatsAppTemplate`).
- **`client.whatsapp`** — number administration: `numberInfo`, `registerPhoneNumber`, `requestVerificationCode`, `verifyPhoneNumber`, `businessProfile`, `updateBusinessProfile`, `updateBusinessProfilePhoto`, `displayName`, `requestDisplayNameChange`, `username`, `setUsername`, `deleteUsername`, `usernameSuggestions`, blocked users (`blockedUsers`, `blockedUserStatus`, `blockUsers`, `unblockUsers`), groups (`groups`, `createGroup`, `group`, `updateGroup`, `deleteGroup`, `addGroupParticipants`, `removeGroupParticipants`, `createGroupInviteLink`, `groupJoinRequests`, `approveGroupJoinRequests`, `rejectGroupJoinRequests`), conversions (`dataset`, `createDataset`, `sendConversionEvent`) and `media` (returns raw bytes).
- **`client.googleBusiness`** — manage a Google Business location's own data: `location`, `updateLocation`, `availableLocationCategories`, `updateHours`, `attributes`, `availableAttributes`, `updateAttributes`, `serviceList`, `updateServiceList`, `foodMenus`, `updateFoodMenus`, `placeActionLinks`, `availablePlaceActionTypes`, `createPlaceActionLink`, `updatePlaceActionLink`, `deletePlaceActionLink`, `media`, `createMedia`, `deleteMedia`.
- **`client.placements`** (`list`, `setActiveProfile`) and **`client.apiKeys`** (`list`, `create`, `delete`) — account-wide keys only.
- **Profiles:** `assignToGroup`, `dailyStats` (with `attribution`), `followerHistory`, `participantStatus` (Instagram), `resolveMention` (LinkedIn), `instagramAvailableAudio`, `facebookPage` / `updateFacebookPage`, and chat backfill — `backfillChats`, `chatSyncs`, `chatSync` (`ChatSync`). `Profile` gains `username`, `platform_id`, `platform_url`, `avatar_url`, `inactive_reason` and `placements_sync_status`; `Placement` gains `avatar_url`; `PostSync` gains `placement_id`.
- **Comments:** `edit` (Facebook, YouTube), `pin` / `unpin` (TikTok), `privateReply` accepts `quickReplies`, `buttons`, `card` and `elements`, and `listAll` accepts `placementId`. `Comment` gains `external_edited_at`.
- **Chats:** `markRead`, `startTyping`, `stopTyping`.
- **Carousels:** `messages.send({ elements })` with the new `MessageElement` type (up to 10 cards, Facebook and Instagram). `Message.elements` and `Message.story_reply`.
- **Post params:** `alt_text` (string or per-media array) on Facebook, Instagram, LinkedIn, Bluesky, Threads, Pinterest and Twitter; `made_with_ai` on Instagram and Facebook; Facebook `link` and `countries`; LinkedIn `format: "poll"` with `poll_question` / `poll_options` / `poll_duration_days`, plus `countries` and `reshare_urn`; Threads `topic_tag`; TikTok `upload_as_draft`, `cover_url`, `thumb_offset`; Instagram `audio_id`, `audio_volume`, `video_volume`, `strip_audio`.
- **`cover_file`** on Instagram, TikTok, YouTube and Pinterest params: a local path is uploaded with the post (the request switches to multipart even without `mediaFiles`); a base64 data URL is sent as-is. Works on `posts.create()` and `posts.update()`.
- `posts.create({ skipDuplicateCheck: true })` sends `X-Skip-Duplicate-Check`. `media` items may be `{ url }` objects as well as strings.
- `PlatformResult` gains `profile_id`, `profile_name`, `permalink` and `attachments`; `ThreadChild` gains `platforms`, so you can see whether each item in a thread went out.
- `profileGroups.connectOAuth()` takes `onboarding` (`"instagram"` / `"facebook"` for Instagram, `"api"` / `"business_app"` for WhatsApp) and `refreshConnection`; both are typed on `initializeConnection()`'s `extra` too.
- **Webhooks:** `platform_post.edited`, `platform_post.edit_failed`, `profile.placements_synced`, `placement.orphaned`, `placement.restored`, `comment.delivery_unconfirmed`, `comment.edited`, `comment.edit_failed`, `profile_comment.deleted`, `message_template.status_updated`, `message_template.category_updated`, `placement.name_status_updated`, `placement.quality_updated` and `whatsapp.automatic_event`, plus the previously missing `comment.failed`, `comment.failed_waiting_for_retry`, `profile_comment.failed`, `profile_comment.failed_waiting_for_retry` and `referral.received`. `parseWebhookEvent()` threw on these before.
- `ForbiddenError` (403 — account canceled or past due, or the platform refused) and `RateLimitError` (429, with `retryAfter` from the `Retry-After` header).
- Examples: `google-business.ts`, `whatsapp-templates.ts`, `whatsapp-groups.ts`, `dm-carousel.ts`, `edit-published-post.ts`; onboarding options in `initialize-connection.ts`.

### Changed

- `InstagramParams.trial_strategy` is now `"MANUAL" | "SS_PERFORMANCE"` (was `boolean`, which the API never accepted).
- `posts.update()` on a **published** post now edits it on the platforms: only `body`, `platforms.youtube.title`, `platforms.pinterest.title` and `platforms.pinterest.destination_link` may change.

## [1.13.0] - 2026-08-17

### Added

- **Interactive DMs on Facebook and Instagram.** `messages.send()` accepts **`quickReplies`** (up to 13 tappable chips above the participant's composer, gone once tapped — each `{ title, payload }`, typed as the new `QuickReply`) and **`buttons`** (up to 3 attached to the message, each `{ type: "web_url", title, url }` or `{ type: "postback", title, payload }`, typed as `MessageButton`). An optional **`card`** (`MessageCard`: `subtitle`, `image_url`, `default_action`) fills in the rest of the card carrying `buttons`, and requires them. Meta's equivalent of what Telegram has had via `replyMarkup`.
- **`Message.tapped_action`** — set on inbound messages created by a tap, typed as the new `TappedAction` (`kind`, `payload`, `title`) with the `TappedActionKind` union. Present on the `message.*` webhook payloads too, so you no longer dig through `platform_data` for the payload you set. Derived rather than stored, so it also resolves for taps recorded earlier, including Instagram ice-breaker taps and Telegram callback queries (`kind: "callback_query"` — the one part of this that isn't Meta-only).
- `Message.quick_replies`, `Message.buttons`, and `Message.card`, echoing back what was sent.
- Quick-replies and buttons examples in `examples/manage-messages.ts`, plus the previously undocumented `replyMarkup` / `replyToExternalId` in the README's Direct Messages section.

### Notes

- Buttons are delivered as a Meta generic template and your `body` becomes its element title, so **`body` is capped at 80 characters when buttons are present** — Meta's limit, not ours; longer text is rejected with a `422` naming the length. Buttons cannot be combined with media.
- **Instagram is stricter than Messenger**: it delivers quick replies only on a plain-text message, so `quickReplies` with media or with `buttons` returns `422` on Instagram while both are accepted on Facebook.
- Meta-only — `quickReplies` / `buttons` / `card` return `422` on Telegram and Bluesky chats, where `replyMarkup` remains the Telegram equivalent.
- Validation is server-side and names the offending index (e.g. `buttons[1].url must be an https:// URL`), surfacing as the usual error for a `422`. The SDK does not duplicate the limits.
- The new params are sent on the JSON path only. To combine quick replies with an attachment, pass `media` as a hosted URL rather than uploading via `mediaFiles`.

## [1.12.0] - 2026-08-06

### Added

- **Post syncs & backfill.** `profiles.backfillPosts(id, { from })` walks a profile's feed backwards from the newest post and imports the history behind it; `profiles.postSyncs(id, { trigger, status, page, perPage })` and `profiles.postSync(id, postSyncId)` expose every post pull — the one fired on connect, the recurring poll, and backfills — as a new `PostSync` type, with `PostSyncTrigger` and `PostSyncStatus`.
- **`comments.listAll({ postIds, profiles, from, to, page, perPage })`** — comments across every post in the profile group in one request. Flat: replies are their own entries linked by `parent_external_id`, typed as the new `BulkComment` (adds `post_id`, `profile_id`, `platform`).
- `from` and `to` options on `comments.list()`, filtering on when PostProxy received the comment.
- **Idempotency.** Every write method accepts an `idempotencyKey` option, sent as the `Idempotency-Key` header, so a dropped connection no longer forces a choice between a duplicate write and a lost one.
- `ConflictError` (409), raised for a duplicate submission (`response.duplicate_post_id`), a backfill already running (`response.profile_sync_id`), or an in-flight idempotency key. Previously these surfaced as a bare `PostProxyError`.
- **Instagram user tags.** `InstagramParams.user_tags` with the new `InstagramUserTag` type (`username`, `x`, `y`, `media_index`) — tag accounts on feed posts, reels, and stories.
- `StatsRecord.raw_stats` — every metric under its original platform name, alongside the normalized `stats`.
- `examples/backfill-posts.ts`, and cross-post comment listing in `examples/manage-comments.ts`.

### Changed

- LinkedIn post stats now normalize `likes`, `comments`, `shares`, and `clicks` alongside `impressions` (server-side; `stats` was already an open map).
- `HUMAN_AGENT` is now approved on **both** Facebook and Instagram and extends the reply window to 7 days. `messages.send(chatId, { tag: "HUMAN_AGENT" })` is unchanged — see the README for Meta's policy limits.

## [1.11.0] - 2026-07-14

### Added

- `profiles.iceBreakers(id)`, `profiles.setIceBreakers(id, iceBreakers)`, and `profiles.deleteIceBreakers(id)` for managing Instagram DM ice breakers, with `IceBreaker` and `IceBreakersResponse` types.
- `profiles.assignPlacementToGroup(id, { placementId, targetProfileGroupId })` to move a placement (Facebook Page, Telegram channel, GBP location) to another profile group; returns the new `AssignedPlacement` type.
- `Placement.metadata` field.
- Twitter polls: `TwitterFormat` now includes `"poll"`, and `TwitterParams` gains `poll_options` (2-4 choices, max 25 chars each) and `poll_duration_minutes` (5-10080).

## [1.10.0] - 2026-06-03

### Added

- **Direct Messages API.** New `chats` resource (`list`, `create`, `get`, `archive`, `unarchive`) and `messages` resource (`list`, `send`, `get`, `edit`, `react`, `unreact`), with `Chat`, `Message`, `Reaction`, and shared `Attachment` types. Supports Facebook Messenger, Instagram, Telegram, and Bluesky.
- `comments.privateReply(postId, commentId, profileId, text)` — sends a DM in reply to a comment's author (Instagram/Facebook); returns a `Message`.
- `Comment.attachments` (array of `Attachment`) and `Comment.metadata` fields.
- New webhook event types: `profile_comment.created`, `message.received`, `message.sent`, `message.delivered`, `message.read`, `message.edited`, `message.deleted`, `message.failed_waiting_for_retry`, `message.failed`, `reaction.received`, with typed payloads `MessageEventData`, `ReactionEventData`, and `ProfileCommentCreatedData` added to the `WebhookEvent` discriminated union.

## [1.9.0] - 2026-05-15

### Added

- `google_business` platform value for posts and profiles.
- `profileComments` resource: `list`, `get`, `create`, `delete` for review replies via `/api/profiles/:profile_id/comments`.
- Per-media platform error reporting: `Media.platforms[]` containing `MediaPlatformError` entries with `error_details`.
