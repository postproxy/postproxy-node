import { PostProxy } from "postproxy-sdk";

const API_KEY = "POSTPROXY_API_KEY";
const PROFILE_ID = "your-instagram-profile-id";

async function main() {
  const client = new PostProxy(API_KEY);

  const chats = await client.chats.list(PROFILE_ID, { perPage: 1 });
  const chat = chats.data[0];

  // Show the participant we're on it, then send a product carousel
  await client.chats.markRead(chat.id);
  await client.chats.startTyping(chat.id);

  await client.messages.send(chat.id, {
    elements: [
      {
        title: "Red sneaker",
        subtitle: "$89 — sizes 38-46",
        image_url: "https://cdn.example.com/red.png",
        buttons: [{ type: "web_url", title: "Buy", url: "https://shop.example.com/red" }],
      },
      {
        title: "Blue sneaker",
        subtitle: "$92 — back in stock soon",
        image_url: "https://cdn.example.com/blue.png",
        buttons: [{ type: "postback", title: "Notify me", payload: "NOTIFY:blue" }],
      },
    ],
  });

  await client.chats.stopTyping(chat.id);
}

main().catch(console.error);
