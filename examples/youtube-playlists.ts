import { PostProxy } from "postproxy-sdk";

const API_KEY = process.env.POSTPROXY_API_KEY!;
const PROFILE_ID = "your-youtube-profile-id";

async function main() {
  const client = new PostProxy(API_KEY);

  // List the channel's playlists, page by page
  let pageToken: string | undefined;
  do {
    const page = await client.profiles.youtubePlaylists(PROFILE_ID, { pageToken });
    for (const p of page.data) {
      console.log(`${p.id}: ${p.title} (${p.privacy_status}, ${p.item_count} videos)`);
    }
    pageToken = page.next_page_token ?? undefined;
  } while (pageToken);

  // Create a playlist and publish a video into it
  const playlist = await client.profiles.createYouTubePlaylist(PROFILE_ID, "Tutorials", {
    description: "Step-by-step guides",
    privacyStatus: "public",
  });

  const post = await client.posts.create("How to set up your account", [PROFILE_ID], {
    media: ["https://example.com/tutorial.mp4"],
    platforms: {
      youtube: { title: "How to set up your account", playlist_id: playlist.id },
    },
  });
  console.log("Post:", post.id);

  // Rename it later; fields left out keep their value
  await client.profiles.updateYouTubePlaylist(PROFILE_ID, playlist.id, {
    title: "Getting started",
  });

  // Deleting a playlist keeps its videos
  // await client.profiles.deleteYouTubePlaylist(PROFILE_ID, playlist.id);
}

main().catch(console.error);
