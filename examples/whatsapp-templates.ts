import { PostProxy } from "postproxy-sdk";

const API_KEY = "POSTPROXY_API_KEY";
const PROFILE_ID = "your-whatsapp-profile-id";

async function main() {
  const client = new PostProxy(API_KEY);

  // Create a template — Meta reviews it before it can be sent
  const template = await client.whatsappTemplates.create(PROFILE_ID, {
    name: "order_shipped",
    category: "UTILITY",
    language: "en_US",
    components: [
      { type: "BODY", text: "Hi {{1}}, your order {{2}} has shipped." },
    ],
  });
  console.log(template.name, template.status); // "order_shipped" "PENDING"

  // Check approval status (or subscribe to message_template.status_updated)
  const approved = await client.whatsappTemplates.list(PROFILE_ID, {
    status: "APPROVED",
    refresh: true,
  });
  console.log("Approved:", approved.data.map((t) => t.name));

  // Send it to a customer. The phone number id is a placement of the profile.
  const { data: numbers } = await client.profiles.placements(PROFILE_ID);
  const chat = await client.chats.create(PROFILE_ID, "15551234567", {
    placementId: numbers[0].id,
  });

  await client.messages.send(chat.id, {
    template: {
      name: "order_shipped",
      language: "en_US",
      variables: ["Jane", "#1234"],
    },
  });

  // Inside the 24h window, free-form messages work too
  const fresh = await client.chats.get(chat.id);
  if (fresh.within_messaging_window) {
    await client.messages.send(chat.id, {
      location: { latitude: 52.52, longitude: 13.405, name: "Pickup point" },
    });
  }
}

main().catch(console.error);
