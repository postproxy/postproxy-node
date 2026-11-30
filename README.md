# Postproxy Node SDK

TypeScript/JavaScript client for the [Postproxy API](https://postproxy.dev). Fully typed with zero runtime dependencies — uses native `fetch`, `FormData`, and `Blob` (Node.js 18+).

## Installation

```bash
npm install postproxy-sdk
```

Requires Node.js 18+.

## Quick start

```typescript
import { PostProxy } from "postproxy-sdk";

const client = new PostProxy("your-api-key", {
  profileGroupId: "pg-abc",
});

// List profiles
const { data: profiles } = await client.profiles.list();

// Create a post
const post = await client.posts.create(
  "Hello from PostProxy!",
  [profiles[0].id],
);
console.log(post.id, post.status);
```

## Usage

### Client

```typescript
import { PostProxy } from "postproxy-sdk";

// Basic
const client = new PostProxy("your-api-key");

// With a default profile group (applied to all requests)
const client = new PostProxy("your-api-key", {
  profileGroupId: "pg-abc",
});

// With a custom base URL
const client = new PostProxy("your-api-key", {
  baseUrl: "https://custom.postproxy.dev",
});
```

#### Idempotency

Every write method (`POST`/`PUT`/`PATCH`/`DELETE`) accepts an `idempotencyKey`, sent as
the `Idempotency-Key` header. If the connection drops before you see the response, retry
with the same key and you get the original response back instead of a second post:

```typescript
const key = crypto.randomUUID();

const post = await client.posts.create("Hello", ["profile-id"], {
  idempotencyKey: key,
});

// Retrying the same call with the same key replays the original response.
```

Generate a fresh key per logical operation — a UUID is ideal. Keys are scoped to your
account and may be up to 255 characters. The SDK never generates keys or retries for you.

| Situation | Result |
|---|---|
| First request with the key | Runs normally |
| Retry after a success | Original status and body replayed |
| Retry while the first is still running | `ConflictError` (409) — wait and retry |
| Same key, different request body | `ValidationError` (422) |
| Retry after an error response | Runs normally — errors are not replayed |

Only successful (`2xx`) responses are stored, so a request that failed validation or hit a
quota leaves the key free — fix the payload and retry with the same key. Stored responses
are kept for **24 hours**. Requests without a key are unaffected.

### Posts

```typescript
// List posts (paginated)
const page = await client.posts.list({ page: 0, perPage: 10, status: "draft" });
console.log(page.total, page.data);

// Filter by platform and schedule
const page = await client.posts.list({
  platforms: ["instagram", "tiktok"],
  scheduledAfter: "2025-06-01T00:00:00Z",
});

// Posts sent to one profile, in full (media, insights, attachments). perPage is capped at 100
const full = await client.posts.list({ profileId: "profile-id", includeMedia: true, perPage: 50 });

// Get a single post
const post = await client.posts.get("post-id");

// Create a post
const post = await client.posts.create(
  "Check out our new product!",
  ["profile-id-1", "profile-id-2"],
);

// Create a draft
const post = await client.posts.create(
  "Draft content",
  ["profile-id"],
  { draft: true },
);

// Create with media URLs
const post = await client.posts.create(
  "Photo post",
  ["profile-id"],
  { media: ["https://example.com/image.jpg"] },
);

// Create with local file uploads
const post = await client.posts.create(
  "Posted with a local file!",
  ["profile-id"],
  { mediaFiles: ["./photo.jpg", "./video.mp4"] },
);

// Create with platform-specific params
import type { PlatformParams } from "postproxy-sdk";

const post = await client.posts.create(
  "Cross-platform post",
  ["ig-profile", "tt-profile"],
  {
    platforms: {
      instagram: { format: "reel", collaborators: ["@friend"] },
      tiktok: { format: "video", privacy_status: "PUBLIC_TO_EVERYONE" },
    },
  },
);

// Media items can be URL strings or { url } objects
const post = await client.posts.create("Photos", ["profile-id"], {
  media: ["https://example.com/1.jpg", { url: "https://example.com/2.jpg" }],
});

// Alt text, AI disclosure, and other per-platform params
await client.posts.create("Launch day", ["ig-profile", "li-profile", "fb-profile"], {
  media: ["https://example.com/1.jpg", "https://example.com/2.jpg"],
  platforms: {
    instagram: { alt_text: ["Our team", "The product"], made_with_ai: false },
    linkedin: { alt_text: "Our team and the product", countries: ["US", "CA"], organization_id: "123" },
    facebook: { countries: ["US"] },
  },
});

// Facebook link post (text-only — renders the link preview card)
await client.posts.create("Read the announcement", ["fb-profile"], {
  platforms: { facebook: { link: "https://example.com/blog/launch" } },
});

// LinkedIn poll
await client.posts.create("Quick question for you all", ["li-profile"], {
  platforms: {
    linkedin: {
      format: "poll",
      organization_id: "123",
      poll_question: "Tabs or spaces?",
      poll_options: ["Tabs", "Spaces"],
      poll_duration_days: 7, // 1, 3, 7 or 14
    },
  },
});

// Threads topic tag, TikTok draft with a custom cover
await client.posts.create("New drop", ["threads-profile", "tt-profile"], {
  media: ["https://example.com/clip.mp4"],
  platforms: {
    threads: { topic_tag: "Sneakers" },
    tiktok: { format: "video", upload_as_draft: true, cover_url: "https://example.com/cover.jpg" },
  },
});

// Custom cover image (Instagram, TikTok, YouTube, Pinterest): a hosted URL…
await client.posts.create("New video", ["yt-profile"], {
  media: ["https://example.com/video.mp4"],
  platforms: { youtube: { title: "Launch", cover_url: "https://example.com/cover.jpg" } },
});
// …or a local file, uploaded with the post (switches the request to multipart)…
await client.posts.create("New video", ["tt-profile"], {
  media: ["https://example.com/video.mp4"],
  platforms: { tiktok: { format: "video", cover_file: "./cover.jpg" } },
});
// …or a base64 data URL
await client.posts.create("New pin", ["pin-profile"], {
  media: ["https://example.com/video.mp4"],
  platforms: { pinterest: { board_id: "board-id", cover_file: "data:image/jpeg;base64,/9j/4AAQ..." } },
});

// Instagram reel with licensed music (profiles connected via Facebook login).
// Find an audio_id with client.profiles.instagramAvailableAudio().
await client.posts.create("Summer vibes", ["ig-profile"], {
  media: ["https://example.com/reel.mp4"],
  platforms: {
    instagram: { format: "reel", audio_id: "1234567890", audio_volume: 60, video_volume: 30 },
  },
});

// TikTok (Business login) with a trending track: audio_id is a song_clip_id from
// client.profiles.tiktokTrendingMusic()
await client.posts.create("New drop", ["tt-profile"], {
  media: ["https://example.com/video.mp4"],
  platforms: { tiktok: { format: "video", audio_id: "song-clip-id", audio_volume: 60, video_volume: 20 } },
});

// Facebook reel with a location and collaborator Pages
await client.posts.create("Opening night", ["fb-profile"], {
  media: ["https://example.com/reel.mp4"],
  platforms: {
    facebook: { format: "reel", page_id: "page-id", location_id: "1234567890", collaborators: ["9876543210"] },
  },
});

// Comment to DM (Facebook and Instagram posts and reels): people who comment a
// keyword get a private reply
await client.posts.create("Comment GUIDE and we'll send it over", ["ig-profile"], {
  media: ["https://example.com/reel.mp4"],
  platforms: {
    instagram: {
      format: "reel",
      comment_dm: {
        keywords: ["guide"],
        text: "Here's the guide: https://example.com/guide",
        public_reply: "Sent! Check your DMs",
        delay_seconds: 30,
      },
    },
  },
});

// Add, change or remove comment_dm on a published post: send only `platforms`
await client.posts.update("post-id", {
  platforms: { instagram: { comment_dm: { keywords: ["guide", "link"], text: "Here you go" } } },
});
await client.posts.update("post-id", { platforms: { instagram: { comment_dm: null } } });

// Skip the duplicate check (otherwise an identical post submitted moments
// ago raises ConflictError)
await client.posts.create("Same text again", ["profile-id"], { skipDuplicateCheck: true });

// Schedule a post
const post = await client.posts.create(
  "Scheduled post",
  ["profile-id"],
  { scheduledAt: "2025-12-25T09:00:00Z" },
);

// Publish a draft
const post = await client.posts.publishDraft("post-id");

// Update a post (only drafts and scheduled posts >5min before publish)
// All fields are optional — send only what you want to change
const updated = await client.posts.update("post-id", {
  body: "Updated content",
});

// Edit a post that's already published. Only the body, the YouTube title and
// the Pinterest title / destination_link can change; anything else is a 422.
// The edit is pushed to the platforms in the background — watch for the
// platform_post.edited / platform_post.edit_failed webhooks.
await client.posts.update("published-post-id", {
  body: "Fixed a typo",
  platforms: { youtube: { title: "Better title" } },
});

// Update platform params only (merged with existing)
await client.posts.update("post-id", {
  platforms: { youtube: { privacy_status: "unlisted" } },
});

// Replace profiles and media (full replace)
await client.posts.update("post-id", {
  profiles: ["twitter", "threads"],
  media: ["https://example.com/new.jpg"],
});

// Remove all media
await client.posts.update("post-id", { media: [] });

// Replace the thread
await client.posts.update("post-id", {
  thread: [
    { body: "Updated first reply" },
    { body: "Updated second reply", media: ["https://example.com/img.jpg"] },
  ],
});

// Create a thread post
const post = await client.posts.create(
  "Thread starts here",
  ["profile-id"],
  {
    thread: [
      { body: "Second post in the thread" },
      { body: "Third with media", media: ["https://example.com/img.jpg"] },
    ],
  },
);
console.log(post.thread); // ThreadChild[]
// Each thread item is delivered on its own; its platforms[] shows whether it went out
for (const child of post.thread) {
  console.log(child.platforms.map((p) => `${p.platform}: ${p.status}`));
}

// Delete a post
const result = await client.posts.delete("post-id");
console.log(result.deleted); // true

// Delete a post and also remove it from social platforms
const result = await client.posts.delete("post-id", { deleteOnPlatform: true });

// Delete from platforms only (keeps DB record). Defaults to all platforms.
const r1 = await client.posts.deleteOnPlatform("post-id");
// Target a single network
const r2 = await client.posts.deleteOnPlatform("post-id", { network: "twitter" });
// Target a specific profile
const r3 = await client.posts.deleteOnPlatform("post-id", { profileId: "prof-abc" });
// Target a specific post profile (covers entire thread for that profile)
const r4 = await client.posts.deleteOnPlatform("post-id", { postProfileId: "pp-abc" });
console.log(r1.deleting); // [{ post_profile_id, platform }]

// Get stats for posts
const stats = await client.posts.stats(["post-id-1", "post-id-2"]);
for (const [postId, postStats] of Object.entries(stats.data)) {
  for (const platform of postStats.platforms) {
    console.log(platform.platform, platform.records);
  }
}

// Get stats with filters (by platform/profile and time range)
const stats = await client.posts.stats(["post-id"], {
  profiles: ["instagram", "twitter"],
  from: "2026-02-01T00:00:00Z",
  to: "2026-02-24T00:00:00Z",
});
```

### Webhooks

```typescript
// List webhooks
const { data: webhooks } = await client.webhooks.list();

// Get a webhook
const webhook = await client.webhooks.get("wh-id");

// Create a webhook
const webhook = await client.webhooks.create(
  "https://example.com/webhook",
  ["post.published", "post.failed"],
  { description: "My webhook" },
);
console.log(webhook.id, webhook.secret);

// Update a webhook
const webhook = await client.webhooks.update("wh-id", {
  events: ["post.published"],
  enabled: false,
});

// Delete a webhook
const result = await client.webhooks.delete("wh-id");

// List deliveries
const deliveries = await client.webhooks.deliveries("wh-id", {
  page: 0,
  perPage: 10,
});
```

#### Signature verification

Verify incoming webhook signatures using HMAC-SHA256:

```typescript
import { verifySignature } from "postproxy-sdk";

const isValid = verifySignature(
  requestBody,                          // raw request body string
  request.headers["x-postproxy-signature"],  // "t=...,v1=..."
  "whsec_...",                          // webhook secret
);
```

#### Event types and typed payloads

Subscribe to any of these events (or pass `["*"]` for all):

- **Posts:** `post.processed`, `post.imported`, `platform_post.published`, `platform_post.failed`, `platform_post.failed_waiting_for_retry`, `platform_post.edited`, `platform_post.edit_failed`, `platform_post.insights`, `media.failed`
- **Profiles:** `profile.connected`, `profile.disconnected`, `profile.stats`, `profile.placements_synced`, `placement.orphaned`, `placement.restored`
- **Comments:** `comment.created`, `comment.failed`, `comment.failed_waiting_for_retry`, `comment.delivery_unconfirmed`, `comment.edited`, `comment.edit_failed`, `profile_comment.created`, `profile_comment.failed`, `profile_comment.failed_waiting_for_retry`, `profile_comment.edited`, `profile_comment.deleted`
- **Messages:** `message.received`, `message.sent`, `message.delivered`, `message.read`, `message.edited`, `message.deleted`, `message.failed_waiting_for_retry`, `message.failed`, `reaction.received`, `referral.received`, `chat.thread_control_changed`, `chat.thread_control_requested`
- **WhatsApp:** `message_template.status_updated`, `message_template.category_updated`, `placement.name_status_updated`, `placement.quality_updated`, `whatsapp.automatic_event`

`parseWebhookEvent` validates the envelope and returns a discriminated union — the `type` field narrows `data` to the right payload type. The `message.*` events share the `MessageEventData` payload (`{ message: Message }`), `reaction.received` uses `ReactionEventData`, and `profile_comment.created` uses `ProfileCommentCreatedData`:

```typescript
import { parseWebhookEvent, WebhookParseError } from "postproxy-sdk";

try {
  const event = parseWebhookEvent(requestBody);
  switch (event.type) {
    case "profile.stats":
      console.log(event.data.profile_id, event.data.stats);
      break;
    case "platform_post.published":
      console.log("Published:", event.data.platform_id);
      break;
    case "comment.created":
      console.log(`${event.data.author_username}: ${event.data.body}`);
      break;
    case "message.received":
      // event.data is MessageEventData
      console.log(`New DM in ${event.data.message.chat_id}: ${event.data.message.body}`);
      break;
    case "reaction.received":
      // event.data is ReactionEventData
      console.log(`${event.data.action}: ${event.data.emoji}`);
      break;
    case "profile_comment.created":
      // event.data is ProfileCommentCreatedData
      console.log(`Review: ${event.data.body}`);
      break;
    case "platform_post.edited":
      console.log("Edit went live on", event.data.platform);
      break;
    case "chat.thread_control_changed":
      // event.data is ThreadControlChangedEventData
      console.log(`Chat ${event.data.chat.id} now owned by ${event.data.new_owner_app_id}`);
      break;
    case "message_template.status_updated":
      // event.data is MessageTemplateEventData
      console.log(`${event.data.name}: ${event.data.status}`);
      break;
    // ... other cases are exhaustively typed
  }
} catch (e) {
  if (e instanceof WebhookParseError) {
    console.error("Bad webhook body:", e.message);
  }
}
```

### Queues

```typescript
// List all queues
const { data: queues } = await client.queues.list();

// Get a queue
const queue = await client.queues.get("queue-id");
console.log(queue.name, queue.timeslots, queue.enabled);

// Get next available slot
const nextSlot = await client.queues.nextSlot("queue-id");
console.log(nextSlot.next_slot);

// Create a queue with timeslots
const queue = await client.queues.create("Morning Posts", "profile-group-id", {
  description: "Weekday morning content",
  timezone: "America/New_York",
  jitter: 10,
  timeslots: [
    { day: 1, time: "09:00" },
    { day: 2, time: "09:00" },
    { day: 3, time: "09:00" },
  ],
});

// Update a queue
const queue = await client.queues.update("queue-id", {
  jitter: 15,
  timeslots: [
    { day: 6, time: "10:00" },        // add new timeslot
    { id: 1, _destroy: true },         // remove existing timeslot
  ],
});

// Pause/unpause a queue
await client.queues.update("queue-id", { enabled: false });

// Delete a queue
const result = await client.queues.delete("queue-id");
console.log(result.deleted); // true

// Add a post to a queue
const post = await client.posts.create(
  "This post will be scheduled by the queue",
  ["profile-id"],
  { queueId: "queue-id", queuePriority: "high" },
);
```

### Comments

```typescript
// List comments on a post (paginated)
const comments = await client.comments.list("post-id", "profile-id");
for (const comment of comments.data) {
  console.log(comment.author_username, comment.body);

  // Author signals (e.g. follower_count, is_verified_user) when the platform provides them
  console.log(comment.metadata);

  // Media attached to the comment (image/video/audio/gif/external/file)
  for (const att of comment.attachments) {
    console.log(`  ${att.type}: ${att.url} (${att.status})`);
  }

  for (const reply of comment.replies ?? []) {
    console.log(`  ${reply.author_username}: ${reply.body}`);
  }
}

// List with pagination
const comments = await client.comments.list("post-id", "profile-id", {
  page: 2,
  perPage: 10,
});

// Filter by when PostProxy received the comment (created_at, not posted_at).
// A bare date means that date's start of day. Applies to top-level comments —
// one in range brings its full replies array with it.
const recent = await client.comments.list("post-id", "profile-id", {
  from: "2026-03-25",
  to: "2026-03-26T12:00:00Z",
});

// Get a single comment
const comment = await client.comments.get("post-id", "comment-id", "profile-id");

// Create a comment
const comment = await client.comments.create("post-id", "profile-id", "Great post!");

// Reply to a comment
const reply = await client.comments.create("post-id", "profile-id", "Thanks!", {
  parentId: "comment-id",
});

// Attach one image (Facebook, Threads) or video (Threads); text may be null
await client.comments.create("post-id", "profile-id", "Like this one", {
  media: ["https://example.com/photo.jpg"],
});
await client.comments.create("post-id", "profile-id", null, {
  media: [{ content_type: "image/png", base64: "iVBORw0KGgo..." }],
});

// Delete a comment
const result = await client.comments.delete("post-id", "comment-id", "profile-id");
console.log(result.accepted); // true

// Hide / unhide a comment
await client.comments.hide("post-id", "comment-id", "profile-id");
await client.comments.unhide("post-id", "comment-id", "profile-id");

// Like / unlike a comment
await client.comments.like("post-id", "comment-id", "profile-id");
await client.comments.unlike("post-id", "comment-id", "profile-id");

// Edit a comment you published (Facebook and YouTube). Runs in the
// background — comment.edited / comment.edit_failed report the outcome.
await client.comments.edit("post-id", "comment-id", "profile-id", "Corrected text");

// Pin / unpin a comment (TikTok)
await client.comments.pin("post-id", "comment-id", "profile-id");
await client.comments.unpin("post-id", "comment-id", "profile-id");

// Privately reply to a comment's author via DM (Instagram/Facebook) — returns a Message
const dm = await client.comments.privateReply(
  "post-id",
  "comment-id",
  "profile-id",
  "Thanks — DM-ing you the details.",
);
console.log(dm.id, dm.chat_id);

// Private replies take the same interactive options as messages.send() —
// quickReplies, buttons, card, and a carousel of elements (text may be empty
// then). One private reply per comment, within 7 days of it.
await client.comments.privateReply("post-id", "comment-id", "profile-id", "", {
  elements: [
    { title: "Red sneaker", image_url: "https://cdn.example.com/red.png",
      buttons: [{ type: "web_url", title: "Shop", url: "https://shop.example.com/red" }] },
    { title: "Blue sneaker", image_url: "https://cdn.example.com/blue.png",
      buttons: [{ type: "web_url", title: "Shop", url: "https://shop.example.com/blue" }] },
  ],
});
```

#### Comments across posts

`comments.listAll()` returns comments spanning every post in the profile group in one
request — the comments counterpart to `posts.stats()`. Every filter is optional.

**This list is flat.** Unlike the per-post list, replies are not nested: every comment,
top-level or reply, is its own entry linked to its parent by `parent_external_id`, so
`total` counts every comment and paging is exact.

```typescript
const all = await client.comments.listAll({
  profiles: ["instagram", "prof-abc"],  // profile IDs or network names, mixed
  postIds: ["post-1", "post-2"],        // omit for every post in scope
  placementId: "page-123",              // one Facebook Page / LinkedIn org
  from: "2026-03-25",
  perPage: 50,                          // max 100
});

for (const c of all.data) {
  // Each entry says where it came from, so you can act on it with the
  // post-scoped methods above.
  console.log(c.platform, c.post_id, c.profile_id, c.body);

  if (c.parent_external_id) {
    console.log("  ↳ reply to", c.parent_external_id);
  }
}

// Reply to one of them
await client.comments.create(all.data[0].post_id, all.data[0].profile_id, "Thanks!", {
  parentId: all.data[0].id,
});
```

Unknown or out-of-scope IDs in `postIds` and `profiles` are ignored rather than erroring.
Results are ordered newest first by receipt time.

### Direct Messages

Send and receive direct messages (chats + messages) on Facebook Messenger, Instagram, WhatsApp, Telegram, and Bluesky. A chat represents a conversation with one participant; messages flow inbound and outbound within it.

```typescript
// List chats for a DM-capable profile (paginated)
const chats = await client.chats.list("profile-id", { perPage: 20 });
for (const chat of chats.data) {
  console.log(chat.participant_username, chat.last_message_at);
}

// Find or create a chat with a participant
const chat = await client.chats.create("profile-id", "participant-external-id", {
  participantUsername: "jane_doe",
});

// Get a single chat
const c = await client.chats.get(chat.id);

// Archive / unarchive a chat (Bluesky only)
await client.chats.archive(chat.id);
await client.chats.unarchive(chat.id);

// Mark the latest inbound message read (sends the read receipt on WhatsApp)
await client.chats.markRead(chat.id);

// Typing indicator (Facebook, Instagram, WhatsApp)
await client.chats.startTyping(chat.id);
await client.chats.stopTyping(chat.id);

// Thread control (Facebook & Instagram): move the conversation between Meta apps
// sharing the inbox. Each returns the chat; `metadata.thread_control` holds the owner.
await client.chats.passThreadControl(chat.id, "263902037430900", { metadata: "escalated to support" });
await client.chats.takeThreadControl(chat.id);
await client.chats.releaseThreadControl(chat.id);
await client.chats.requestThreadControl(chat.id);
const owner = await client.chats.threadOwner(chat.id); // { app_id, expires_at }

// List messages in a chat (filter by direction/status)
const messages = await client.messages.list(chat.id, { direction: "inbound" });
for (const msg of messages.data) {
  console.log(`[${msg.direction}] ${msg.body}`);
  for (const att of msg.attachments) {
    console.log(`  ${att.type}: ${att.url}`);
  }
  for (const r of msg.reactions) {
    console.log(`  reaction: ${r.emoji}`);
  }
}

// Send a text message
const sent = await client.messages.send(chat.id, { body: "Yes, we ship worldwide!" });

// Send outside the 24h window with a message tag (Facebook/Instagram)
await client.messages.send(chat.id, { body: "Following up.", tag: "HUMAN_AGENT" });

// Send media by hosted URL
await client.messages.send(chat.id, { media: ["https://cdn.example.com/photo.png"] });

// Send media from a local file (multipart upload)
await client.messages.send(chat.id, { mediaFiles: ["./photo.png"] });

// Get a single message
const message = await client.messages.get(sent.id);

// Edit an outbound message (Telegram only)
await client.messages.edit(sent.id, { body: "Updated answer." });

// React / unreact (Facebook & Instagram)
await client.messages.react(sent.id, { reaction: "love", emoji: "❤️" });
await client.messages.unreact(sent.id);

// Telegram: thread under a message and attach an inline keyboard
await client.messages.send(chat.id, {
  body: "Pick one",
  replyToExternalId: "4821",
  replyMarkup: {
    inline_keyboard: [[{ text: "Track order", callback_data: "track:9821" }]],
  },
});
```

#### Quick replies and buttons (Facebook & Instagram)

Meta's two interactive primitives. **Quick replies** are chips above the participant's
composer that disappear once tapped; **buttons** are attached to the message and stay in
the thread. Telegram's equivalent is `replyMarkup` above — passing `quickReplies` or
`buttons` on a Telegram or Bluesky chat returns `422`.

```typescript
// Quick replies — up to 13. `title` ≤ 20 chars, `payload` ≤ 1000.
await client.messages.send(chat.id, {
  body: "What can I help with?",
  quickReplies: [
    { title: "Track order", payload: "TRACK" },
    { title: "Talk to support", payload: "HELP" },
  ],
});

// Buttons — up to 3, each either web_url or postback. `card` is optional and
// requires `buttons`.
await client.messages.send(chat.id, {
  body: "Your order shipped",
  buttons: [
    { type: "web_url", title: "Track", url: "https://shop.example.com/o/123" },
    { type: "postback", title: "Cancel", payload: "CANCEL:123" },
  ],
  card: {
    subtitle: "Arriving Friday",
    image_url: "https://cdn.example.com/shoe.png",
    default_action: { type: "web_url", url: "https://shop.example.com/o/123" },
  },
});
```

Buttons are delivered as a Meta generic template and your `body` becomes the template's
element title — so **`body` is capped at 80 characters when buttons are present**. That is
Meta's limit, not Postproxy's, and a longer body is rejected with a `422` naming the
length. Buttons cannot be combined with media. Instagram is stricter than Messenger: it
delivers quick replies only on a plain-text message, so `quickReplies` with media or with
`buttons` returns `422` on Instagram while both are accepted on Facebook.

Validation happens server-side and names the offending index — `buttons[1].url must be an
https:// URL` — surfacing as the SDK's usual error for a `422`.

> The new params are sent on the JSON path only. To combine quick replies with an
> attachment, pass `media` as a hosted URL rather than uploading via `mediaFiles`.

A tap comes back as an **inbound message** carrying `tapped_action`:

```typescript
const inbound = await client.messages.list(chat.id, { direction: "inbound" });
for (const msg of inbound.data) {
  if (msg.tapped_action) {
    // kind: "quick_reply" | "postback" | "callback_query"
    console.log(msg.tapped_action.kind, msg.tapped_action.payload);
  }
}
```

Subscribe to `message.received` to react to taps as they happen — the same field is on the
webhook payload. `tapped_action` is derived rather than stored, so it also resolves for
taps recorded before Postproxy exposed it, including Instagram ice-breaker taps and
Telegram callback queries (`kind: "callback_query"`). A tap also opens the 24h window.

#### Carousels (Facebook & Instagram)

`elements` sends a horizontally scrolling carousel of up to 10 cards. Each card needs a
`title` (≤ 80 chars) plus at least one of `subtitle`, `image_url`, `default_action` or
`buttons` (≤ 3). A carousel can't be combined with `body`, `buttons` or `card`.

```typescript
await client.messages.send(chat.id, {
  elements: [
    {
      title: "Red sneaker",
      subtitle: "$89",
      image_url: "https://cdn.example.com/red.png",
      buttons: [{ type: "web_url", title: "Buy", url: "https://shop.example.com/red" }],
    },
    {
      title: "Blue sneaker",
      subtitle: "$92",
      image_url: "https://cdn.example.com/blue.png",
      buttons: [{ type: "postback", title: "Notify me", payload: "NOTIFY:blue" }],
    },
  ],
});
```

#### WhatsApp

WhatsApp chats run through a phone number, so creating one takes the `placementId` (the
phone number id from `profiles.placements()`). Send exactly one of `body`, `media`,
`template`, `interactive`, `location` or `contacts` per message. Outside the 24-hour
customer service window (`chat.within_messaging_window === false`) only an approved
template gets through.

```typescript
const chat = await client.chats.create("wa-profile-id", "15551234567", {
  placementId: "phone-number-id",
});

// Template — address it by name (+ language) or id. Variables are positional:
// header, then body, then dynamic URL buttons.
await client.messages.send(chat.id, {
  template: {
    name: "order_update",
    language: "en_US",
    variables: ["Jane", "#1234"],
    button_params: [{ index: 0, sub_type: "url", text: "1234" }],
  },
});

// Location, contacts, and Meta's interactive messages (buttons, lists, ...)
await client.messages.send(chat.id, {
  location: { latitude: 52.52, longitude: 13.405, name: "Our store", address: "Main St 1" },
});
await client.messages.send(chat.id, {
  contacts: [{ name: { formatted_name: "Support" }, phones: [{ phone: "+15550000000" }] }],
});
await client.messages.send(chat.id, {
  interactive: {
    type: "button",
    body: { text: "Did that help?" },
    action: { buttons: [{ type: "reply", reply: { id: "yes", title: "Yes" } }] },
  },
});

// Send options
await client.messages.send(chat.id, { body: "https://example.com", linkPreview: true });
await client.messages.send(chat.id, { media: ["https://example.com/invoice.pdf"], filename: "invoice.pdf" });
await client.messages.send(chat.id, { media: ["https://example.com/note.ogg"], voiceNote: true });
```

Templates, number registration, the business profile, groups and more are managed through
`client.whatsappTemplates` and `client.whatsapp` — see [WhatsApp management](#whatsapp-management).

#### The `HUMAN_AGENT` tag

`HUMAN_AGENT` is Meta's Human Agent message tag, approved for Postproxy on **both
Facebook and Instagram**. It extends the reply window from 24 hours to **7 days** after the
participant's last inbound message, and allows free-form content (no template).

Postproxy does not enforce the 7-day ceiling — past it, Meta rejects the send and the
message lands in `status: "failed"` with the platform error in `error_details`. The tag is
ignored on Telegram, and Bluesky has no messaging window at all.

> ⚠️ **Use it only for a human replying to the participant's own inquiry.** Sending
> promotional content, offers, or automated re-engagement under this tag violates Meta's
> policy and can get that Page or Instagram account's messaging capability suspended —
> you lose the ability to send DMs from it. The penalty is scoped to the offending
> account, not to your other profiles.

### Profile comments (Google Business reviews)

Profile-level comments expose Google Business reviews and replies. Reviews are user-generated — the SDK lets you list/get them and reply to or delete your own replies. Reviews sync twice daily.

```typescript
// List reviews for a profile (paginated)
const reviews = await client.profileComments.list("profile-id");
for (const review of reviews.data) {
  console.log(review.author_username, review.platform_data?.star_rating, review.body);
  for (const reply of review.replies) {
    console.log(`  reply: ${reply.body}`);
  }
}

// Filter by placement (location)
const reviews = await client.profileComments.list("profile-id", {
  placementId: "accounts/123/locations/456",
});

// Get a single review
const review = await client.profileComments.get("profile-id", "review-id");

// Reply to a review (parent_id is the review id)
const reply = await client.profileComments.create("profile-id", "review-id", "Thanks for visiting!");

// Delete your reply
await client.profileComments.delete("profile-id", "reply-id");
```

### Profiles

```typescript
// List all profiles
const { data: profiles } = await client.profiles.list();

// List profiles in a specific group (overrides client default)
const { data: profiles } = await client.profiles.list({ profileGroupId: "pg-other" });

// Get a single profile
const profile = await client.profiles.get("profile-id");
console.log(profile.name, profile.platform, profile.status);

// Get available placements for a profile
const { data: placements } = await client.profiles.placements("profile-id");
for (const p of placements) {
  console.log(p.id, p.name);
}

// Move a placement (e.g. a Facebook Page or Telegram channel) to another group
const placement = await client.profiles.assignPlacementToGroup("profile-id", {
  placementId: "placement-external-id",
  targetProfileGroupId: "pg-other",
});
console.log(placement.profile_group_id); // "pg-other"

// Move the whole profile (with its placements) to another group
await client.profiles.assignToGroup("profile-id", "pg-other");

// Daily stats and follower history
const daily = await client.profiles.dailyStats("profile-id", {
  from: "2026-09-01",
  to: "2026-09-30",
  attribution: "publish", // or "received" (default)
});
for (const day of daily.data.records) console.log(day.date, day.impressions);

const followers = await client.profiles.followerHistory("profile-id", { from: "2026-09-01" });
for (const day of followers.data.records) console.log(day.date, day.followers_total);

// Instagram: whether a DM participant is verified / follows you
const status = await client.profiles.participantStatus("ig-profile-id", "igsid-123");

// LinkedIn: resolve a company page to the URN used to @-mention it
const mention = await client.profiles.resolveMention("li-profile-id", "https://www.linkedin.com/company/acme");
console.log(mention.urn); // "urn:li:organization:123"

// Instagram (Facebook login): music for reels — pass the id as platforms.instagram.audio_id
const audio = await client.profiles.instagramAvailableAudio("ig-profile-id", {
  audioType: "music", // or "original_sound"
  searchQuery: "summer",
});

// Instagram (Facebook login): incoming collaboration invites
const { collaboration_invites, next_cursor } =
  await client.profiles.instagramCollaborationInvites("ig-profile-id");
await client.profiles.acceptInstagramCollaborationInvite("ig-profile-id", collaboration_invites[0].media_id);
await client.profiles.declineInstagramCollaborationInvite("ig-profile-id", "17890000000000001");

// Pinterest boards — a board is a placement; its id is the board_id you publish to
const board = await client.profiles.createPinterestBoard("pin-profile-id", "Summer Recipes", {
  description: "Light dinners for hot days",
  privacy: "PUBLIC", // or "PROTECTED"
});
await client.profiles.deletePinterestBoard("pin-profile-id", board.id); // also deletes its Pins

// YouTube playlists — publish into one with platforms.youtube.playlist_id
const { data: playlists, next_page_token } = await client.profiles.youtubePlaylists("yt-profile-id");
const playlist = await client.profiles.createYouTubePlaylist("yt-profile-id", "Tutorials", {
  description: "Step-by-step guides",
  privacyStatus: "public",
});
await client.profiles.updateYouTubePlaylist("yt-profile-id", playlist.id, { privacyStatus: "unlisted" });
await client.profiles.deleteYouTubePlaylist("yt-profile-id", playlist.id);

// Facebook Page about / contact info
const page = await client.profiles.facebookPage("fb-profile-id", "page-id");
await client.profiles.updateFacebookPage("fb-profile-id", "page-id", {
  about: "Coffee roasters since 2010",
  website: "https://example.com",
});

// Facebook reels: who was invited to collaborate, and whether they accepted
const { collaborators } = await client.profiles.facebookReelCollaborators("fb-profile-id", "post-id");
console.log(collaborators.map((c) => `${c.name}: ${c.invite_status}`));

// Facebook Page bans (users are numeric Facebook user ids, up to 50 per call)
const { blocked_users, next_cursor: nextBlocked } =
  await client.profiles.facebookBlockedUsers("fb-profile-id", "page-id", { limit: 50 });
const status = await client.profiles.facebookBlockedUserStatus("fb-profile-id", "page-id", "1234567890");
const blocked = await client.profiles.blockFacebookUsers("fb-profile-id", "page-id", ["1234567890"]);
console.log(blocked.succeeded, blocked.failed);
await client.profiles.unblockFacebookUsers("fb-profile-id", "page-id", ["1234567890"]);

// TikTok: the creator's posting settings (allowed privacy levels, max video length)
const { data: creator } = await client.profiles.tiktokCreatorInfo("tt-profile-id");
console.log(creator.privacy_level_options, creator.max_video_post_duration_sec);

// TikTok (Business login): trending music — use a song_clip_id as platforms.tiktok.audio_id
const { data: tracks } = await client.profiles.tiktokTrendingMusic("tt-profile-id", {
  genre: "POP",
  dateRange: "7DAY", // "1DAY" | "7DAY" | "30DAY"
  countryCode: "US",
});
console.log(tracks[0]?.commercial_music_name, tracks[0]?.trending_song_clip?.song_clip_id);

// Ice breakers (Instagram DMs): FAQ prompts shown when a user opens a chat
const { ice_breakers } = await client.profiles.iceBreakers("profile-id");

await client.profiles.setIceBreakers("profile-id", [
  { question: "What services do you offer?", payload: "services" },
  { question: "What are your hours?", payload: "hours" },
]); // 1-4 items

await client.profiles.deleteIceBreakers("profile-id");

// Delete a profile
const result = await client.profiles.delete("profile-id");
console.log(result.success); // true
```

#### Post syncs & backfill

Postproxy mirrors posts published natively on a platform into your account. Every one of
those pulls is recorded as a **post sync**: the one fired when the profile connects, the
recurring poll, and any backfill you start.

```typescript
// Start a backfill — walks the feed backwards from the newest post in batches
// of 25 until it reaches `from` or the platform stops returning posts.
const sync = await client.profiles.backfillPosts("profile-id", {
  from: "2025-01-01",
});
console.log(sync.id, sync.status); // "sync456def" "pending"

// Facebook, LinkedIn and Google Business: only some placements
await client.profiles.backfillPosts("fb-profile-id", { from: "2025-01-01", placementIds: ["page-id"] });

// Poll it to completion — finished when status is "completed" or "failed"
let run = await client.profiles.postSync("profile-id", sync.id);
console.log(run.posts_imported, "of", run.posts_seen, "back to", run.oldest_posted_at);

// List recent runs (kept for 30 days), newest first
const runs = await client.profiles.postSyncs("profile-id", {
  trigger: "backfill",   // connect | scheduled | backfill
  status: "completed",   // pending | running | completed | failed
  perPage: 25,
});
```

| `PostSync` field | Description |
|---|---|
| `id` | Sync identifier |
| `profile_id` | Profile this run belongs to |
| `kind` | Always `posts` today |
| `trigger` | `connect`, `scheduled`, or `backfill` |
| `status` | `pending`, `running`, `completed`, or `failed` |
| `started_at` / `completed_at` | ISO 8601 timestamps, `null` until set |
| `posts_seen` | Posts the platform returned across the run |
| `posts_imported` | Posts that were **new** and got created |
| `backfill_from` | The date floor requested; `null` for `connect`/`scheduled` |
| `oldest_posted_at` | Publish date of the oldest post the run reached |
| `error` | Platform error message when `status` is `failed` |
| `created_at` | ISO 8601 timestamp |

**How far back a backfill reaches depends on the platform's API**, not on Postproxy: where
history is pageable we follow it, otherwise the run ends early with whatever it got and
still reports `status: "completed"`.

Only one backfill runs per profile at a time — starting a second throws `ConflictError`
carrying the running one's id:

```typescript
try {
  await client.profiles.backfillPosts("profile-id", { from: "2025-01-01" });
} catch (e) {
  if (e instanceof ConflictError) {
    const running = e.response?.profile_sync_id;
    // Poll the run that's already going.
  }
}
```

Posts you already have are skipped, so overlapping backfills are safe. Imported posts
behave exactly like ones the poll picks up (`source: "imported"`, `post.imported`
webhook), but a backfill's follow-up work is queued at a lower priority so a deep run
can't slow down publishing.

#### Chat backfill

`backfillChats()` imports DM history the same way `backfillPosts()` imports posts. Runs
are `ChatSync` records (`chats_seen`, `messages_imported`, `oldest_updated_at`).

```typescript
const run = await client.profiles.backfillChats("profile-id", { from: "2026-01-01" });
// Facebook: only some Pages
await client.profiles.backfillChats("fb-profile-id", { from: "2026-01-01", placementIds: ["page-id"] });
const latest = await client.profiles.chatSync("profile-id", run.id);
const runs = await client.profiles.chatSyncs("profile-id", { status: "completed" });
```

### Profile Groups

```typescript
// List all groups
const { data: groups } = await client.profileGroups.list();

// Get a single group
const group = await client.profileGroups.get("pg-id");
console.log(group.name, group.profiles_count);

// Create a group
const group = await client.profileGroups.create("My New Group");

// Delete a group (must have no profiles)
const result = await client.profileGroups.delete("pg-id");
console.log(result.deleted); // true

// Initialize a social platform OAuth connection
const conn = await client.profileGroups.initializeConnection(
  "pg-id",
  "instagram",
  "https://yourapp.com/callback",
);
// For OAuth platforms the response is { url, success }; redirect the user to `url`.
if ("url" in conn) console.log(conn.url);

// Pick the onboarding flow: Instagram via Facebook login (needed for reel music),
// WhatsApp via the Cloud API ("api") or the WhatsApp Business app ("business_app").
await client.profileGroups.connectOAuth("pg-id", "instagram", "https://yourapp.com/callback", {
  onboarding: "facebook",
});
await client.profileGroups.connectOAuth("pg-id", "whatsapp", "https://yourapp.com/callback", {
  onboarding: "business_app",
});

// WhatsApp: prefill the business details in Meta's signup
await client.profileGroups.initializeConnection("pg-id", "whatsapp", "https://yourapp.com/callback", {
  business: { name: "Acme", email: "hello@acme.com", website: "https://acme.com", country: "US" },
});

// Re-authorize an existing connection
await client.profileGroups.connectOAuth("pg-id", "linkedin", "https://yourapp.com/callback", {
  refreshConnection: true,
});

// Bluesky uses an app password (no OAuth). The response is synchronous.
const bsky = await client.profileGroups.connectBluesky("pg-id", {
  identifier: "yourname.bsky.social",
  appPassword: "xxxx-xxxx-xxxx-xxxx",
});
console.log(bsky.profile.id);

// Telegram is "bring your own bot" — submit a token from @BotFather, then
// poll placements until the user adds the bot as administrator to a channel.
const tg = await client.profileGroups.connectTelegram("pg-id", {
  botToken: "123456789:ABCdef-GhIJklMnOpQrStUvWxYz",
});
console.log(tg.profile.id, tg.next_step);

let placements: { id: string; name: string }[] = [];
while (placements.length === 0) {
  const result = await client.profiles.placements(tg.profile.id);
  placements = result.data;
  if (placements.length === 0) await new Promise((r) => setTimeout(r, 3000));
}
console.log("Channels:", placements);
```

### Placements & API keys

Both require an **account-wide** API key.

```typescript
// Every placement (Facebook Page, LinkedIn org, WhatsApp number, ...) across groups
const { data: placements } = await client.placements.list({ perPage: 50 });
for (const p of placements) {
  console.log(p.platform, p.name, "via", p.active_profile.name);
}

// When several connected profiles reach the same placement, pick the one to use
await client.placements.setActiveProfile("placement-id", "profile-id");

// Group-scoped API keys
const key = await client.apiKeys.create("CI pipeline", "pg-id");
console.log(key.token); // shown only once
const { data: keys } = await client.apiKeys.list();
await client.apiKeys.delete(key.id);
```

### Google Business management

Manage a Google Business Profile location's own data — separate from posting to it.
`locationId` is the placement id from `profiles.placements()`. Google's camelCased
payloads pass through untouched, so you can PATCH back what you GET; updates take a
`fields` list naming what to change.

```typescript
const gbp = client.googleBusiness;

const location = await gbp.location("gbp-profile-id", "location-id");
await gbp.updateLocation("gbp-profile-id", "location-id", ["websiteUri"], {
  websiteUri: "https://example.com",
});
await gbp.updateHours("gbp-profile-id", "location-id", {
  fields: ["regularHours"],
  regularHours: {
    periods: [{ openDay: "MONDAY", openTime: { hours: 9 }, closeDay: "MONDAY", closeTime: { hours: 17 } }],
  },
});

// Categories and attributes
await gbp.availableLocationCategories("gbp-profile-id", "location-id", "US", { filter: "coffee" });
const attrs = await gbp.attributes("gbp-profile-id", "location-id");
await gbp.availableAttributes("gbp-profile-id", "location-id");
await gbp.updateAttributes("gbp-profile-id", "location-id", [
  { name: "attributes/has_wi_fi", values: [true] },
], { attributeMask: ["attributes/has_wi_fi"] });

// Services and food menus
await gbp.serviceList("gbp-profile-id", "location-id");
await gbp.updateServiceList("gbp-profile-id", "location-id", [/* serviceItems */]);
await gbp.foodMenus("gbp-profile-id", "location-id");
await gbp.updateFoodMenus("gbp-profile-id", "location-id", [/* menus */]);

// Place action links (booking, ordering, ...)
await gbp.availablePlaceActionTypes("gbp-profile-id", "location-id");
await gbp.createPlaceActionLink("gbp-profile-id", "location-id", {
  uri: "https://book.example.com",
  placeActionType: "APPOINTMENT",
  isPreferred: true,
});
const links = await gbp.placeActionLinks("gbp-profile-id", "location-id");
await gbp.updatePlaceActionLink("gbp-profile-id", "location-id", "locations/1/placeActionLinks/2", ["uri"], {
  uri: "https://book.example.com/new",
});
await gbp.deletePlaceActionLink("gbp-profile-id", "location-id", "locations/1/placeActionLinks/2");

// Photos and videos
await gbp.createMedia("gbp-profile-id", "location-id", "https://example.com/storefront.jpg", {
  category: "EXTERIOR",
  mediaFormat: "PHOTO",
});
const media = await gbp.media("gbp-profile-id", "location-id");
await gbp.deleteMedia("gbp-profile-id", "location-id", "accounts/1/locations/1/media/9");

// Search keywords that showed the location, month by month (max 12 months)
const { months } = await gbp.searchKeywords("gbp-profile-id", "location-id", {
  fromMonth: "2026-07",
  toMonth: "2026-09",
});
for (const { month, keywords } of months) {
  // Low-volume keywords have impressions: null and an impressions_threshold bound
  for (const k of keywords) console.log(month, k.keyword, k.impressions ?? `<${k.impressions_threshold}`);
}
```

### WhatsApp management

`phoneNumberId` is the placement id from `profiles.placements()`.

```typescript
// Message templates (submitted to Meta for review)
const tpl = await client.whatsappTemplates.create("wa-profile-id", {
  name: "order_update",
  category: "UTILITY",
  language: "en_US",
  components: [{ type: "BODY", text: "Hi {{1}}, order {{2}} has shipped." }],
});
const { data: templates } = await client.whatsappTemplates.list("wa-profile-id", { status: "APPROVED" });
await client.whatsappTemplates.get("wa-profile-id", "order_update", { language: "en_US" });
await client.whatsappTemplates.update("wa-profile-id", tpl.id, { message_send_ttl_seconds: 3600 });
await client.whatsappTemplates.delete("wa-profile-id", "order_update"); // every language
await client.whatsappTemplates.library("wa-profile-id", { name: "delivery" });

const wa = client.whatsapp;

// Number registration
await wa.numberInfo("wa-profile-id", "phone-number-id");
await wa.requestVerificationCode("wa-profile-id", "phone-number-id", { method: "SMS", language: "en" });
await wa.verifyPhoneNumber("wa-profile-id", "phone-number-id", "123456");
await wa.registerPhoneNumber("wa-profile-id", "phone-number-id", "000000"); // two-step PIN

// Business profile, display name, username
await wa.updateBusinessProfile("wa-profile-id", "phone-number-id", { about: "We reply fast", websites: ["https://example.com"] });
await wa.updateBusinessProfilePhoto("wa-profile-id", "phone-number-id", { url: "https://example.com/logo.png" });
await wa.requestDisplayNameChange("wa-profile-id", "phone-number-id", "Acme Coffee");
await wa.usernameSuggestions("wa-profile-id", "phone-number-id");
await wa.setUsername("wa-profile-id", "phone-number-id", "acmecoffee");

// Blocked users
await wa.blockUsers("wa-profile-id", "phone-number-id", ["15551234567"]);
await wa.blockedUsers("wa-profile-id", "phone-number-id");

// Groups
const group = await wa.createGroup("wa-profile-id", "phone-number-id", "VIP customers", {
  joinApprovalMode: "approval_required",
});
await wa.createGroupInviteLink("wa-profile-id", "phone-number-id", "group-id");
await wa.groupJoinRequests("wa-profile-id", "phone-number-id", "group-id");
await wa.approveGroupJoinRequests("wa-profile-id", "phone-number-id", "group-id", ["15551234567"]);

// Conversions for click-to-WhatsApp ads (account-level, no phone number id)
await wa.createDataset("wa-profile-id");
await wa.sendConversionEvent("wa-profile-id", {
  event_name: "Purchase",
  event_id: "order-1234",
  chat_id: "chat-id",
  currency: "USD",
  value: 49.0,
});

// Download inbound media
const file = await wa.media("wa-profile-id", "phone-number-id", "media-id");
console.log(file.contentType, file.data.byteLength);
```

### Ads

Manage ads on Meta, Google, LinkedIn, Pinterest and TikTok through one API. Ads connections are in
private preview. Everything lives on `client.ads`, with `accounts`, `campaigns`, `adSets` and
`keywords` underneath.

Campaigns, ad sets and ads share one object shape (`Ad`, told apart by `kind`). Its common fields
are typed; network-specific parts (`targeting`, `creative`, `budget`, `metrics`, ...) are open
objects. Create, update and boost bodies differ per network, so they are sent as you write them,
with the API's snake_case keys. Whatever a network has no equivalent for throws a
`NotSupportedError` (501).

```typescript
// Ad accounts — one per connected ads profile
const { data: accounts } = await client.ads.accounts.list({ platform: "meta_ads" });
const account = await client.ads.accounts.get("ad-account-id", { live: true }); // refetch from the network
const health = await client.ads.accounts.health("ad-account-id");
if (!health.ready) console.log(health.blockers);
const { data: identities } = await client.ads.accounts.identities("tiktok-ad-account-id"); // TikTok only

// Boost a published post (not available on Google)
const ad = await client.ads.boostPost({
  ad_account_id: "ad-account-id",
  post_id: "post-id", // or platform_post_id
  goal: "engagement",
  budget: { amount: 10, type: "daily" },
  schedule: { start: "2026-12-01T00:00:00Z", end: "2026-12-08T00:00:00Z" },
  targeting: { locations: { countries: ["US"] }, age_min: 25, age_max: 45 },
});

// Create a standalone ad; the campaign and ad set are created with it
const created = await client.ads.create(
  {
    ad_account_id: "ad-account-id",
    page_id: "facebook-page-id",
    link: "https://example.com",
    headline: "Spring sale",
    body: "20% off everything this week",
    media: ["https://example.com/banner.jpg"],
    goal: "traffic",
    budget: { amount: 15, type: "daily" },
    targeting: { locations: { countries: ["US"] } },
    call_to_action: { type: "SHOP_NOW" },
    status: "paused",
  },
  { idempotencyKey: "spring-sale-1" },
);

// Or build the tree yourself, then attach to it
const campaign = await client.ads.campaigns.create({ ad_account_id: "ad-account-id", name: "Spring", goal: "traffic" });
const adSet = await client.ads.adSets.create({
  ad_account_id: "ad-account-id",
  campaign_id: campaign.id,
  name: "US 25-45",
  budget: { amount: 15, type: "daily" },
  targeting: { locations: { countries: ["US"] }, age_min: 25, age_max: 45 },
});
await client.ads.create({ ad_account_id: "ad-account-id", attach_to: { ad_set_id: adSet.id } /* creative... */ });

// Dry run (Meta and Google): nothing is created
const check = await client.ads.create({ ad_account_id: "ad-account-id", validate_only: true /* ... */ });
console.log(check.valid, check.validated);
```

List, read and change — the same methods exist on `ads`, `ads.adSets` and `ads.campaigns`:

```typescript
const ads = await client.ads.list({
  status: ["active", "paused"],
  adAccountId: "ad-account-id",
  campaignId: "campaign-id",
  hasDelivery: true,
  search: "spring",
  sort: "spend_desc", // "newest" | "oldest" | "spend_desc" | "spend_asc"
  page: 1,
  perPage: 50,
});
console.log(ads.total, ads.data[0]?.metrics.spend);

// Campaigns with ad sets and ads nested
const tree = await client.ads.tree({ adAccountId: "ad-account-id", depth: "ad" });
for (const c of tree.data) console.log(c.name, c.ad_sets?.length);

await client.ads.update("ad-id", { name: "Renamed" });
await client.ads.adSets.update("ad-set-id", { bid_amount: 1.5 });
await client.ads.campaigns.update("campaign-id", { budget: { amount: 25, type: "daily" } });

const paused = await client.ads.pause("ad-id"); // also resume(), archive()
console.log(paused.updated, paused.skipped_reason);

// Up to 50 campaigns at once
const { data: results } = await client.ads.campaigns.updateStatuses(["campaign-1", "campaign-2"], "paused");

const deleted = await client.ads.campaigns.delete("campaign-id");
console.log(deleted.removed_parents);
```

Analytics and insights:

```typescript
// One object: summary, daily rows and optional breakdowns (default: last 30 days)
const analytics = await client.ads.analytics("ad-id", {
  from: "2026-11-01",
  to: "2026-11-30",
  breakdowns: ["age", "gender"],
});
console.log(analytics.summary.spend, analytics.daily.length, analytics.breakdowns.age);

// Many objects in one ad account, day by day
const insights = await client.ads.insights({
  level: "campaign", // "account" | "campaign" | "ad_set" | "ad"
  adAccountId: "ad-account-id", // or ids: ["campaign-1", "campaign-2"]
  metrics: ["spend", "impressions", "clicks"],
});
console.log(insights.totals, insights.next_page_token);

const review = await client.ads.review("ad-id");
const preview = await client.ads.preview("ad-id", { formats: ["MOBILE_FEED_STANDARD"] }); // Meta, Pinterest
```

Targeting lookups:

```typescript
// Find ids to put in `targeting`; the accepted types depend on the network
const { data: interests } = await client.ads.searchTargeting({ type: "interest", q: "coffee" });
const { data: cities } = await client.ads.searchTargeting({
  type: "location",
  q: "berlin",
  locationType: "city",
  countryCode: "DE",
});

const { data: categories } = await client.ads.browseTargeting({ adAccountId: "ad-account-id" }); // Meta
const dsa = await client.ads.dsaRecommendations({ adAccountId: "ad-account-id" }); // Meta

// Google campaigns: locations, languages, device bid modifiers and the ad schedule
const targeting = await client.ads.campaigns.targeting("campaign-id");
await client.ads.campaigns.updateTargeting("campaign-id", {
  locations: ["2840"],
  devices: [{ device: "mobile", bid_modifier: 1.2 }],
});
await client.ads.campaigns.updateAdSchedule("campaign-id", [
  { day: "monday", start: "09:00", end: "17:00", bid_modifier: 1.5 },
]);
```

Keywords (Google and Pinterest; search terms, ideas and historical metrics are Google only). Keyword
ids are the network's own, e.g. `"<adGroupId>~<criterionId>"` on Google:

```typescript
const kw = client.ads.keywords;

const { data: keywords } = await kw.list({ adAccountId: "ad-account-id", adSetId: "ad-set-id" });
await kw.create({
  adAccountId: "ad-account-id",
  adSetId: "ad-set-id",
  keywords: ["running shoes", { text: "trail shoes", match_type: "phrase", bid: 1.2 }],
});
await kw.update(keywords[0].id, { adAccountId: "ad-account-id", status: "paused" });
await kw.delete(keywords[0].id, { adAccountId: "ad-account-id" });

const { data: negatives } = await kw.listNegative({ adAccountId: "ad-account-id", campaignId: "campaign-id" });
await kw.createNegative({ adAccountId: "ad-account-id", campaignId: "campaign-id", keywords: ["free"] });
await kw.deleteNegative(negatives[0].id, { adAccountId: "ad-account-id" });

const { data: terms } = await kw.searchTerms({ adAccountId: "ad-account-id", campaignId: "campaign-id" });
const { data: ideas } = await kw.generateIdeas({ adAccountId: "ad-account-id", keywords: ["shoes"], url: "https://example.com" });
const { data: history } = await kw.historicalMetrics({ adAccountId: "ad-account-id", keywords: ["shoes"] });
```

Lists stored by Postproxy (`list`, `tree`, `accounts.list`) are paginated (`total`, `page`,
`per_page`). Lists read straight from the network (keywords, search terms, targeting, identities)
return `{ data, next_page_token, cached }` and are cached for a few seconds.

Ads webhooks — `ad.*`, `ad_set.*`, `campaign.*` (`AdEventData`: the ad object plus `changes` /
`previous_status`) and `ad_account.*` (`AdAccountEventData`: the ad account plus `previous_status`,
`sync`, `error` or `spend`) — are parsed by `parseWebhookEvent()` like every other event.

### Profile stats

Retrieve the per-profile stats timeseries. `placementId` is required for `facebook`, `linkedin`, and `telegram` profiles (channels/orgs each have their own series); omit it for other networks.

```typescript
// LinkedIn org — placement_id required
const stats = await client.profiles.getProfileStats("prof_li_001", {
  placementId: "108520199",
  from: "2026-04-01T00:00:00Z",
});
for (const r of stats.data.records) {
  console.log(r.recorded_at, r.stats.followerCount);
}

// Bluesky — no placements
const bskyStats = await client.profiles.getProfileStats("prof_bsky_001");
console.log(bskyStats.data.records.at(-1)?.stats.followersCount);
```

Every stats record (post stats and profile stats alike) carries `raw_stats` alongside the
normalized `stats`, exposing each metric under its **original platform name**:

```typescript
const stats = await client.posts.stats(["post-id"]);
const record = stats.data["post-id"].platforms[0].records[0];

console.log(record.stats.impressions);       // normalized
console.log(record.raw_stats.views);         // Instagram's own name
console.log(record.raw_stats.impression_count); // Twitter/X's own name
```

LinkedIn post stats now normalize `likes`, `comments`, `shares`, and `clicks` alongside
`impressions` — previously only `impressions` was normalized.

## Error handling

All errors extend `PostProxyError`, which includes the HTTP status code and raw response body:

```typescript
import {
  PostProxyError,
  AuthenticationError,   // 401
  BadRequestError,       // 400
  NotFoundError,         // 404
  ForbiddenError,        // 403
  ConflictError,         // 409
  ValidationError,       // 422
  RateLimitError,        // 429
  NotSupportedError,     // 501
  ServiceUnavailableError, // 503
} from "postproxy-sdk";

try {
  await client.posts.get("nonexistent");
} catch (e) {
  if (e instanceof NotFoundError) {
    console.log(e.statusCode);  // 404
    console.log(e.response);    // { error: "Not found" }
  } else if (e instanceof PostProxyError) {
    console.log(`API error ${e.statusCode}: ${e.message}`);
  }
}
```

| Status | Error | Raised for |
|---|---|---|
| 400 | `BadRequestError` | Missing required parameters |
| 401 | `AuthenticationError` | Invalid, missing, or insufficient API key permissions |
| 403 | `ForbiddenError` | Account canceled or past due, or the platform refused the action |
| 404 | `NotFoundError` | Resource does not exist or is not accessible |
| 409 | `ConflictError` | Duplicate submission (`response.duplicate_post_id`), a backfill already running (`response.profile_sync_id`), or an in-flight `Idempotency-Key` |
| 422 | `ValidationError` | Validation failed |
| 429 | `RateLimitError` | Posting rate limit reached, or the platform is rate-limiting — `retryAfter` holds the `Retry-After` seconds |
| 501 | `NotSupportedError` | The network has no equivalent for the request (Ads), e.g. archiving a Google ad |
| 503 | `ServiceUnavailableError` | The API is temporarily unavailable — `retryAfter` holds the `Retry-After` seconds |

## Types

All list methods return a response object with a `data` array — use destructuring to access items directly:

```typescript
const { data: profiles } = await client.profiles.list();
const { data: posts } = await client.posts.list();  // also has total, page, per_page
```

Key types:

| Type | Fields |
|---|---|
| `Post` | id, body, status, scheduled_at, created_at, media, thread, platforms, queue_id, queue_priority |
| `Profile` | id, name, username, status, inactive_reason, platform, platform_id, profile_group_id, expires_at, post_count, avatar_url, platform_url, placements_sync_status |
| `ProfileGroup` | id, name, profiles_count |
| `Media` | id, type, url, status |
| `ThreadChild` | id, body, media, platforms |
| `ThreadChildInput` | body, media |
| `Webhook` | id, url, events, secret, enabled, description, created_at |
| `WebhookDelivery` | id, event_id, event_type, response_status, attempt_number, success, attempted_at, created_at |
| `PlatformResult` | platform, profile_id, profile_name, status, permalink, params, error, error_details, attempted_at, insights, attachments |
| `ListResponse<T>` | data |
| `Comment` | id, external_id, body, status, author_username, author_avatar_url, author_external_id, parent_external_id, like_count, is_hidden, permalink, platform_data, external_edited_at, posted_at, created_at, replies |
| `BulkComment` | Every `Comment` field except `replies`, plus post_id, profile_id, platform — returned by `comments.listAll()` |
| `PostSync` | id, profile_id, placement_id, kind, trigger, status, started_at, completed_at, posts_seen, posts_imported, backfill_from, oldest_posted_at, error, created_at |
| `ChatSync` | id, profile_id, placement_id, kind, trigger, status, started_at, completed_at, chats_seen, messages_imported, backfill_from, oldest_updated_at, error, created_at |
| `AccountPlacement` | id, platform, external_id, name, avatar_url, status, active_profile, linked_profiles |
| `ApiKey` | id, name, profile_group_id, sandbox, token (create only), created_at |
| `WhatsAppTemplate` | id, external_id, profile_id, name, language, category, status, parameter_format, components, variable_count, created_at, updated_at |
| `DailyStatsResponse` | data: profile_id, platform, placement_id, attribution, from, to, data_timezone, records, metrics |
| `FollowerHistoryResponse` | data: profile_id, platform, placement_id, from, to, records (followers_gained/lost/change/total) |
| `AcceptedResponse` | accepted |
| `PaginatedResponse<T>` | total, page, per_page, data |
| `StatsResponse` | data (keyed by post id) |
| `PostStats` | platforms |
| `PlatformStats` | profile_id, platform, records |
| `StatsRecord` | stats, raw_stats, recorded_at |
| `Queue` | id, name, description, timezone, enabled, jitter, profile_group_id, timeslots, posts_count |
| `Timeslot` | id, day, time |
| `NextSlotResponse` | next_slot |

### Platform parameter types

| Type | Platform |
|---|---|
| `FacebookParams` | format (`post`, `story`, `reel`), first_comment, page_id, link, alt_text, made_with_ai, countries |
| `InstagramParams` | format (`post`, `reel`, `story`), first_comment, collaborators, cover_url, cover_file, audio_name, audio_id, audio_volume, video_volume, strip_audio, trial_strategy (`MANUAL`, `SS_PERFORMANCE`), thumb_offset, user_tags, alt_text, made_with_ai, disable_comment, location_id, share_to_feed (reels) |
| `InstagramUserTag` | username, x, y, media_index |
| `TikTokParams` | format (`video`, `image`), privacy_status, photo_cover_index, auto_add_music, made_with_ai, disable_comment, disable_duet, disable_stitch, brand_content_toggle, brand_organic_toggle, upload_as_draft, cover_url, cover_file, thumb_offset |
| `LinkedInParams` | format (`post`, `poll`), organization_id, reshare_urn, alt_text, countries, poll_question, poll_options (2-4, max 30 chars), poll_duration_days (1, 3, 7, 14), document_title, first_comment |
| `YouTubeParams` | format (`post`), title, privacy_status, cover_url, cover_file, made_for_kids, tags, category_id, contains_synthetic_media, playlist_id |
| `PinterestParams` | format (`pin`), title, board_id, destination_link, cover_url, cover_file, thumb_offset, alt_text |
| `ThreadsParams` | format (`post`), alt_text, topic_tag |
| `TwitterParams` | format (`post`, `poll`), alt_text, poll_options (2-4 choices, max 25 chars each; required for `poll`), poll_duration_minutes (5-10080; required for `poll`) |
| `BlueskyParams` | format (`post`), alt_text |
| `TelegramParams` | format (`post`), chat_id (required), parse_mode (`HTML`, `MarkdownV2`), disable_link_preview, disable_notification |

#### Instagram user tags

Tag public Instagram accounts in a post — feed post, reel, or story:

```typescript
await client.posts.create("Shot on location", ["ig-profile-id"], {
  media: ["https://example.com/1.jpg", "https://example.com/2.jpg", "https://example.com/3.mp4"],
  platforms: {
    instagram: {
      format: "post",
      user_tags: [
        { username: "natgeo", x: 0.5, y: 0.4 },              // slide 0 (default)
        { username: "nasa", x: 0.2, y: 0.8, media_index: 1 }, // slide 1
        { username: "spacex", media_index: 2 },               // video slide — username only
      ],
    },
  },
});
```

- **Images require `x` and `y`** — floats `0.0`–`1.0` measured from the top-left corner.
- **Reels and video slides** are tagged by username only; coordinates are ignored and dropped.
- **Stories** accept coordinates but don't need them.
- `media_index` picks the carousel slide (0-based, defaults to `0`, video slides included).
- A leading `@` on a username is stripped for you.

Coordinates outside `0.0`–`1.0`, a `media_index` past the last media item, or an image tag
missing `x`/`y` are rejected with a `ValidationError` naming the offending entry. Accounts
that are private or have tagging turned off are silently skipped by Instagram at publish
time.

Wrap them in `PlatformParams` when passing to `posts.create()`. Telegram needs a `chat_id` per post — list available chats with `client.profiles.placements(profileId)`.

Supported platforms: facebook, instagram, tiktok, linkedin, youtube, twitter, threads, pinterest, bluesky, telegram, google_business, whatsapp (DMs only).

`alt_text` takes a single string or an array matching the order of `media`.

#### Google Business

Google Business posts use the `google_business` key on `PlatformParams`. Pass the location resource path returned by `client.profiles.placements()` as `location_id`. Supported formats: `standard`, `event`, `offer`. CTA actions: `LEARN_MORE`, `BOOK`, `ORDER`, `SHOP`, `SIGN_UP`, `CALL`. Media is limited to one image (≤5 MB).

```typescript
await client.posts.create(
  "Now open weekends!",
  ["gbp-profile-id"],
  {
    media: ["https://example.com/store.jpg"],
    platforms: {
      google_business: {
        format: "standard",
        location_id: "accounts/123/locations/456",
        cta_action_type: "LEARN_MORE",
        cta_url: "https://example.com",
      },
    },
  },
);
```

## Development

```bash
npm install
npm test
npm run build
```

## License

MIT
