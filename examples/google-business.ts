import { PostProxy } from "postproxy-sdk";

const API_KEY = "POSTPROXY_API_KEY";
const PROFILE_ID = "your-google-business-profile-id";

async function main() {
  const client = new PostProxy(API_KEY);
  const gbp = client.googleBusiness;

  // locationId is the placement id of the location
  const { data: placements } = await client.profiles.placements(PROFILE_ID);
  const locationId = placements[0].id;

  // Read and update the location
  const location = await gbp.location(PROFILE_ID, locationId, {
    readMask: "title,phoneNumbers,websiteUri,regularHours",
  });
  console.log("Location:", location);

  await gbp.updateLocation(PROFILE_ID, locationId, ["websiteUri"], {
    websiteUri: "https://example.com",
  });

  // Opening hours: Mon-Fri 9-17
  const weekdays = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
  await gbp.updateHours(PROFILE_ID, locationId, {
    fields: ["regularHours"],
    regularHours: {
      periods: weekdays.map((day) => ({
        openDay: day,
        openTime: { hours: 9 },
        closeDay: day,
        closeTime: { hours: 17 },
      })),
    },
  });

  // Booking link
  const types = await gbp.availablePlaceActionTypes(PROFILE_ID, locationId);
  console.log("Available action types:", types);
  await gbp.createPlaceActionLink(PROFILE_ID, locationId, {
    uri: "https://book.example.com",
    placeActionType: "APPOINTMENT",
    isPreferred: true,
  });

  // Add a storefront photo
  await gbp.createMedia(PROFILE_ID, locationId, "https://example.com/storefront.jpg", {
    category: "EXTERIOR",
    mediaFormat: "PHOTO",
  });
  console.log("Media:", await gbp.media(PROFILE_ID, locationId));

  // Searches that showed the location, month by month
  const { months } = await gbp.searchKeywords(PROFILE_ID, locationId, {
    fromMonth: "2026-07",
    toMonth: "2026-09",
  });
  for (const { month, keywords } of months) {
    for (const k of keywords) {
      // Low-volume keywords report only an upper bound
      console.log(month, k.keyword, k.impressions ?? `<${k.impressions_threshold}`);
    }
  }
}

main().catch(console.error);
