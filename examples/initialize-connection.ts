import { PostProxy } from "postproxy-sdk";

const API_KEY = "your-api-key";
const PROFILE_GROUP_ID = "your-profile-group-id";

async function main() {
  const client = new PostProxy(API_KEY, {
    profileGroupId: PROFILE_GROUP_ID,
  });

  // List profile groups
  const { data: groups } = await client.profileGroups.list();
  console.log("Profile Groups:", groups);

  // Initialize a connection
  const connection = await client.profileGroups.connectOAuth(
    PROFILE_GROUP_ID,
    "instagram",
    "https://your-app.com/callback",
  );
  console.log("Connection URL:", connection.url);

  // Instagram via Facebook login (needed to attach music to reels)
  const igViaFacebook = await client.profileGroups.connectOAuth(
    PROFILE_GROUP_ID,
    "instagram",
    "https://your-app.com/callback",
    { onboarding: "facebook" },
  );
  console.log("Instagram (Facebook login) URL:", igViaFacebook.url);

  // WhatsApp through the WhatsApp Business app ("api" for the Cloud API)
  const whatsapp = await client.profileGroups.connectOAuth(
    PROFILE_GROUP_ID,
    "whatsapp",
    "https://your-app.com/callback",
    { onboarding: "business_app" },
  );
  console.log("WhatsApp URL:", whatsapp.url);

  // After connecting, list a profile's placements (Pages, channels, locations)
  const { data: placements } = await client.profiles.placements("profile-id");
  console.log("Placements:", placements);

  // Move one placement to a different profile group
  await client.profiles.assignPlacementToGroup("profile-id", {
    placementId: placements[0].id,
    targetProfileGroupId: "other-group-id",
  });
}

main().catch(console.error);
