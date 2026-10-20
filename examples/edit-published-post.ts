import { PostProxy, parseWebhookEvent } from "postproxy-sdk";

const API_KEY = "POSTPROXY_API_KEY";

async function main() {
  const client = new PostProxy(API_KEY);

  // Only the body, the YouTube title and the Pinterest title / destination_link
  // can change once a post is published.
  const post = await client.posts.update("published-post-id", {
    body: "Launch day! (now with the right link)",
    platforms: {
      youtube: { title: "Launch day — full walkthrough" },
      pinterest: { destination_link: "https://example.com/launch" },
    },
  });
  console.log(post.platforms.map((p) => `${p.platform}: ${p.permalink}`));
}

// The edit is pushed to each platform in the background. Your webhook handler
// learns how it went:
export function handleWebhook(rawBody: string) {
  const event = parseWebhookEvent(rawBody);
  if (event.type === "platform_post.edited") {
    console.log("Edited on", event.data.platform);
  } else if (event.type === "platform_post.edit_failed") {
    console.log("Edit failed on", event.data.platform, event.data.error);
  }
}

main().catch(console.error);
