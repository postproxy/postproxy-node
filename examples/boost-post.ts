import { PostProxy } from "postproxy-sdk";

const API_KEY = process.env.POSTPROXY_API_KEY!;
const POST_ID = "your-post-id";

async function main() {
  const client = new PostProxy(API_KEY);

  // Pick an ad account that is ready to spend
  const { data: accounts } = await client.ads.accounts.list({ platform: "meta_ads" });
  const account = accounts.find((a) => a.usable);
  if (!account) throw new Error("No usable ad account. Connect an ads profile first.");

  const health = await client.ads.accounts.health(account.id);
  if (!health.ready) {
    console.log("Ad account is not ready:", health.blockers.join("; "));
    return;
  }

  // Find an interest to target
  const { data: interests } = await client.ads.searchTargeting({ type: "interest", q: "coffee" });

  // Boost a published post for a week
  const start = new Date();
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

  const ad = await client.ads.boostPost(
    {
      ad_account_id: account.id,
      post_id: POST_ID,
      goal: "engagement",
      budget: { amount: 10, type: "daily" },
      schedule: { start: start.toISOString(), end: end.toISOString() },
      targeting: {
        locations: { countries: ["US"] },
        age_min: 25,
        age_max: 45,
        interests: interests.slice(0, 1).map((i) => ({ id: i.id, name: i.name })),
      },
    },
    { idempotencyKey: `boost-${POST_ID}` },
  );
  console.log(`Boosted: ad ${ad.id} in campaign ${ad.campaign_id} (${ad.status})`);

  // Review happens on the network; ad.approved / ad.rejected webhooks report it too
  const review = await client.ads.review(ad.id);
  console.log("Review:", review.review?.status ?? "not reviewed yet");
}

main().catch(console.error);
