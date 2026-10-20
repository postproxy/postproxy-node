import { PostProxy, type PlatformParams, type ThreadChildInput } from "postproxy-sdk";

const API_KEY = "POSTPROXY_API_KEY";
const PROFILE_GROUP_ID = "your-profile-group-id";

async function main() {
  const client = new PostProxy(API_KEY, {
    profileGroupId: PROFILE_GROUP_ID,
  });

  // List profiles
  const { data: profiles } = await client.profiles.list();
  console.log("Profiles:", profiles);

  const profileId = profiles[0].id;

  // Create a simple post
  const post = await client.posts.create("Hello from PostProxy SDK!", [
    profileId,
  ], { draft: true });
  console.log("Created post:", post);

  // Create a post with media URLs
  const postWithMedia = await client.posts.create(
    "Check out this image!",
    [profileId],
    {
      media: ["https://example.com/image.jpg"],
      draft: true,
    },
  );
  console.log("Post with media:", postWithMedia);

  // Create a post with file uploads
  const postWithFiles = await client.posts.create(
    "Uploading files!",
    [profileId],
    {
      mediaFiles: ["./photo.jpg"],
    },
  );
  console.log("Post with files:", postWithFiles);

  // Create a post with platform-specific params
  const platforms: PlatformParams = {
    instagram: {
      format: "reel",
      collaborators: ["friend_username"],
    },
    tiktok: {
      privacy_status: "PUBLIC_TO_EVERYONE",
      made_with_ai: true,
    },
  };

  const postWithParams = await client.posts.create(
    "Cross-platform post!",
    [profileId],
    { platforms },
  );
  console.log("Post with platform params:", postWithParams);

  // Create a scheduled post
  const scheduledPost = await client.posts.create(
    "Scheduled post",
    [profileId],
    {
      scheduledAt: "2025-12-25T09:00:00Z",
    },
  );
  console.log("Scheduled post:", scheduledPost);

  // Create a draft and publish it
  const draft = await client.posts.create("Draft post", [profileId], {
    draft: true,
  });
  console.log("Draft:", draft);

  const published = await client.posts.publishDraft(draft.id);
  console.log("Published:", published);

  // List posts with filters
  const postList = await client.posts.list({
    page: 0,
    perPage: 10,
    status: "pending",
  });
  console.log("Posts:", postList);

  // Create a thread post
  const thread: ThreadChildInput[] = [
    { body: "First, connect your social accounts." },
    { body: "Then, create posts with media!", media: ["https://example.com/demo.jpg"] },
    { body: "Finally, schedule or publish instantly." },
  ];

  const threadPost = await client.posts.create(
    "Here's a thread about PostProxy 🧵",
    [profileId],
    { thread },
  );
  console.log("Thread post:", threadPost.id, `(${threadPost.thread.length} children)`);

  // Twitter poll: 2-4 options (max 25 chars each), 5-10080 minutes
  const pollPost = await client.posts.create("Which framework?", ["twitter"], {
    platforms: {
      twitter: {
        format: "poll",
        poll_options: ["Rails", "Django", "Laravel", "Other"],
        poll_duration_minutes: 1440,
      },
    },
  });
  console.log("Poll post:", pollPost.id);

  // TikTok video with a custom cover uploaded from disk
  const coverPost = await client.posts.create("Behind the scenes", ["tiktok"], {
    media: ["https://example.com/bts.mp4"],
    platforms: {
      tiktok: { format: "video", cover_file: "./cover.jpg" },
    },
  });
  console.log("Cover post:", coverPost.id);

  // Delete a post
  const deleted = await client.posts.delete(post.id);
  console.log("Deleted:", deleted);
}

main().catch(console.error);
