import { callTelegram, isTelegramConfigured } from "./api";

// Webhook o'rnatilgan, lekin faqat "message" olsa — guruh hodisalari (my_chat_member) ham qo'shiladi.
// Manzil va maxfiy kalit o'zgarmaydi; webhook o'rnatilmagan bo'lsa hech narsa qilinmaydi.

export const TELEGRAM_UPDATES = ["message", "my_chat_member"];

export async function ensureTelegramWebhookUpdates(): Promise<boolean> {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!isTelegramConfigured() || !secret) return false;
  const info = await callTelegram("getWebhookInfo", {});
  const r = (info.result ?? {}) as { url?: string; allowed_updates?: string[] };
  if (!info.ok || !r.url) return false;
  const have = new Set(r.allowed_updates ?? []);
  if (TELEGRAM_UPDATES.every((u) => have.has(u))) return false;
  const set = await callTelegram("setWebhook", { url: r.url, secret_token: secret, allowed_updates: TELEGRAM_UPDATES });
  if (set.ok) console.log("Telegram webhook: allowed_updates =", TELEGRAM_UPDATES.join(", "));
  return set.ok;
}
