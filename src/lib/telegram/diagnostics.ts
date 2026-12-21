import { callTelegram, isTelegramConfigured } from "./api";
import { TELEGRAM_UPDATES } from "./webhook-setup";

// Bot holati (ustoz uchun): webhook qayerga ulangan, qaysi hodisalarni oladi, oxirgi xato; shu jarayonda kelgan
// oxirgi guruh hodisasi va ishlov xatosi (server xotirasida — loglarni ochmasdan sababni ko'rish uchun).

type Event = { at: string; text: string };
const g = globalThis as { __itxivaTgGroupEvent?: Event; __itxivaTgGroupError?: Event };

export function recordGroupEvent(text: string): void {
  g.__itxivaTgGroupEvent = { at: new Date().toISOString(), text: text.slice(0, 200) };
}

export function recordGroupError(error: unknown): void {
  g.__itxivaTgGroupError = { at: new Date().toISOString(), text: (error instanceof Error ? error.message : String(error)).slice(0, 300) };
}

export interface TelegramDiagnostics {
  configured: boolean;
  secretSet: boolean;
  bot: { username: string | null; readsAllGroupMessages: boolean; canJoinGroups: boolean } | null;
  webhook: {
    url: string | null;
    expectedUrl: string;
    allowedUpdates: string[];
    missingUpdates: string[];
    pending: number;
    lastError: string | null;
    lastErrorAt: string | null;
  } | null;
  lastGroupEvent: Event | null;
  lastGroupError: Event | null;
  problems: string[];
}

export function expectedWebhookUrl(): string {
  const site = (process.env.NEXT_PUBLIC_APP_URL || "https://www.itxiva.uz").replace(/\/$/, "");
  return `${site}/api/telegram/webhook`;
}

export async function getTelegramDiagnostics(): Promise<TelegramDiagnostics> {
  const configured = isTelegramConfigured();
  const secretSet = Boolean(process.env.TELEGRAM_WEBHOOK_SECRET);
  const out: TelegramDiagnostics = { configured, secretSet, bot: null, webhook: null, lastGroupEvent: g.__itxivaTgGroupEvent ?? null, lastGroupError: g.__itxivaTgGroupError ?? null, problems: [] };
  if (!configured) {
    out.problems.push("Serverda bot tokeni (TELEGRAM_BOT_TOKEN) yo'q.");
    return out;
  }
  if (!secretSet) out.problems.push("Serverda TELEGRAM_WEBHOOK_SECRET yo'q: sayt Telegram xabarlarini qabul qilmaydi.");

  const [me, info] = await Promise.all([callTelegram("getMe", {}), callTelegram("getWebhookInfo", {})]);
  if (me.ok) {
    const r = me.result as { username?: string; can_read_all_group_messages?: boolean; can_join_groups?: boolean };
    out.bot = { username: r.username ?? null, readsAllGroupMessages: Boolean(r.can_read_all_group_messages), canJoinGroups: r.can_join_groups !== false };
    if (!out.bot.canJoinGroups) out.problems.push("Botni guruhlarga qo'shish o'chirilgan (@BotFather → Bot Settings → Allow Groups).");
  } else out.problems.push(`Telegram bilan bog'lanib bo'lmadi: ${me.description ?? "noma'lum xato"}`);

  if (info.ok) {
    const r = info.result as { url?: string; allowed_updates?: string[]; pending_update_count?: number; last_error_message?: string; last_error_date?: number };
    // allowed_updates bo'sh — Telegram'da «hammasi» (chat_member'dan boshqa), ya'ni my_chat_member ham keladi
    const allowed = r.allowed_updates ?? [];
    const missing = allowed.length === 0 ? [] : TELEGRAM_UPDATES.filter((u) => !allowed.includes(u));
    out.webhook = {
      url: r.url || null,
      expectedUrl: expectedWebhookUrl(),
      allowedUpdates: allowed,
      missingUpdates: missing,
      pending: r.pending_update_count ?? 0,
      lastError: r.last_error_message ?? null,
      lastErrorAt: r.last_error_date ? new Date(r.last_error_date * 1000).toISOString() : null,
    };
    if (!r.url) out.problems.push("Webhook o'rnatilmagan: bot saytga hech narsa yubormaydi.");
    else if (!sameSite(r.url, out.webhook.expectedUrl)) out.problems.push(`Webhook boshqa manzilga ulangan: ${r.url}`);
    if (missing.length) out.problems.push(`Webhook guruh hodisalarini olmaydi (${missing.join(", ")} yo'q).`);
    if (r.last_error_message && r.last_error_date && Date.now() / 1000 - r.last_error_date < 86_400) out.problems.push(`Telegram saytga yubora olmadi: ${r.last_error_message}`);
  }
  return out;
}

/** www bilan va www'siz — bir sayt; yo'li webhook bo'lishi shart */
function sameSite(a: string, b: string): boolean {
  try {
    const x = new URL(a);
    const y = new URL(b);
    return x.hostname.replace(/^www\./, "") === y.hostname.replace(/^www\./, "") && x.pathname === y.pathname;
  } catch {
    return false;
  }
}

/** Webhook'ni to'g'rilash: shu sayt manzili, maxfiy kalit va kerakli hodisalar. Navbatdagi hodisalar saqlanadi */
export async function fixTelegramWebhook(): Promise<{ ok: boolean; message: string }> {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!isTelegramConfigured() || !secret) return { ok: false, message: "Serverda bot tokeni yoki TELEGRAM_WEBHOOK_SECRET yo'q" };
  // Hozirgi manzil shu sayt bo'lsa — o'zgarmaydi (www/www'siz yo'naltirishga tushib qolmasin)
  const info = await callTelegram("getWebhookInfo", {});
  const current = ((info.result ?? {}) as { url?: string }).url ?? "";
  const url = current && sameSite(current, expectedWebhookUrl()) ? current : expectedWebhookUrl();
  const r = await callTelegram("setWebhook", { url, secret_token: secret, allowed_updates: TELEGRAM_UPDATES });
  return r.ok ? { ok: true, message: "Webhook yangilandi" } : { ok: false, message: r.description ?? "Telegram rad etdi" };
}
