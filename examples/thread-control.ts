import { PostProxy } from "postproxy-sdk";

const API_KEY = process.env.POSTPROXY_API_KEY!;

// Meta's own inbox apps
const PAGE_INBOX_APP_ID = "263902037430900";
const INSTAGRAM_INBOX_APP_ID = "1217981644879628";

async function main() {
  const client = new PostProxy(API_KEY);

  // A Facebook or Instagram chat
  const chatId = "your-chat-id";

  // Who controls the conversation right now? Both fields are null when idle.
  const owner = await client.chats.threadOwner(chatId);
  console.log("Owner app:", owner.app_id, "until", owner.expires_at);

  // Escalate to a human in Meta's inbox
  const chat = await client.chats.passThreadControl(chatId, PAGE_INBOX_APP_ID, {
    metadata: "escalated to support",
  });
  console.log("Thread control:", chat.metadata?.thread_control);

  // Later: take it back (needs Conversation Routing on the Page) ...
  await client.chats.takeThreadControl(chatId);
  // ... or, without Conversation Routing, ask the owner to pass it back and
  // wait for the chat.thread_control_changed webhook.
  // await client.chats.requestThreadControl(chatId);

  // Done: let the conversation go idle
  await client.chats.releaseThreadControl(chatId);

  void INSTAGRAM_INBOX_APP_ID;
}

main().catch(console.error);
