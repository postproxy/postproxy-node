import { PostProxy } from "postproxy-sdk";

const API_KEY = "POSTPROXY_API_KEY";
const PROFILE_ID = "your-whatsapp-profile-id";
const PHONE_NUMBER_ID = "your-phone-number-id";

async function main() {
  const client = new PostProxy(API_KEY);
  const wa = client.whatsapp;

  // Business profile
  await wa.updateBusinessProfile(PROFILE_ID, PHONE_NUMBER_ID, {
    about: "Fresh coffee, fast replies",
    websites: ["https://example.com"],
  });

  // Create a group and share its invite link
  const group = await wa.createGroup(PROFILE_ID, PHONE_NUMBER_ID, "VIP customers", {
    description: "Early access to new roasts",
    joinApprovalMode: "approval_required",
  });
  const groupId = String(group.id);
  const invite = await wa.createGroupInviteLink(PROFILE_ID, PHONE_NUMBER_ID, groupId);
  console.log("Invite link:", invite);

  // Approve everyone waiting to join
  const requests = await wa.groupJoinRequests(PROFILE_ID, PHONE_NUMBER_ID, groupId);
  console.log("Join requests:", requests);
  await wa.approveGroupJoinRequests(PROFILE_ID, PHONE_NUMBER_ID, groupId, ["15551234567"]);

  // Block a spammer
  await wa.blockUsers(PROFILE_ID, PHONE_NUMBER_ID, ["15557654321"]);

  // Report a purchase back to Meta for a click-to-WhatsApp ad
  await wa.sendConversionEvent(PROFILE_ID, {
    event_name: "Purchase",
    event_id: "order-1234",
    phone: "15551234567",
    currency: "USD",
    value: 24.5,
  });
}

main().catch(console.error);
