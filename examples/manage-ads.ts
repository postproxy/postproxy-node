import { PostProxy, NotSupportedError } from "postproxy-sdk";

const API_KEY = process.env.POSTPROXY_API_KEY!;
const AD_ACCOUNT_ID = "your-ad-account-id";

async function main() {
  const client = new PostProxy(API_KEY);

  // Campaigns with their ad sets and ads, highest spend first
  const tree = await client.ads.tree({
    adAccountId: AD_ACCOUNT_ID,
    status: ["active", "paused"],
    sort: "spend_desc",
    depth: "ad",
  });
  for (const campaign of tree.data) {
    console.log(`${campaign.name} [${campaign.status}] spend=${campaign.metrics.spend ?? 0}`);
    for (const adSet of campaign.ad_sets ?? []) {
      console.log(`  ${adSet.name} [${adSet.status}]`);
      for (const ad of adSet.ads ?? []) {
        console.log(`    ${ad.name} [${ad.status}]`);
      }
    }
  }

  const campaign = tree.data[0];
  if (!campaign) return;

  // Last 30 days for one campaign, split by country
  const analytics = await client.ads.campaigns.analytics(campaign.id, { breakdowns: ["country"] });
  console.log("Summary:", analytics.summary);
  for (const day of analytics.daily) {
    console.log(day.date, day.spend, day.clicks);
  }

  // Daily rows for every campaign in the account
  const insights = await client.ads.insights({
    level: "campaign",
    adAccountId: AD_ACCOUNT_ID,
    metrics: ["spend", "impressions", "clicks"],
  });
  console.log("Totals:", insights.totals);

  // Raise the budget, then pause the campaign
  await client.ads.campaigns.update(campaign.id, { budget: { amount: 25, type: "daily" } });
  const paused = await client.ads.campaigns.pause(campaign.id);
  console.log(paused.updated ? "Paused" : `Skipped: ${paused.skipped_reason}`);

  // Pause or activate several campaigns at once
  const result = await client.ads.campaigns.updateStatuses(
    tree.data.map((c) => c.id),
    "active",
  );
  for (const row of result.data) {
    console.log(row.id, row.ok ? row.status : row.error);
  }

  // Not every network supports every action
  try {
    await client.ads.campaigns.archive(campaign.id);
  } catch (e) {
    if (e instanceof NotSupportedError) console.log("Archive is not available:", e.message);
    else throw e;
  }

  // Keywords (Google and Pinterest)
  try {
    const { data: keywords } = await client.ads.keywords.list({ adAccountId: AD_ACCOUNT_ID });
    for (const k of keywords) {
      console.log(`${k.text} (${k.match_type}) ${k.status}`);
    }
  } catch (e) {
    if (!(e instanceof NotSupportedError)) throw e;
  }
}

main().catch(console.error);
