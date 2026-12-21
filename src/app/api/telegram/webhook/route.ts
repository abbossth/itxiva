import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram/api";
import { consumeTelegramLinkToken } from "@/lib/telegram/link";
import { ensureChatFromMessage, examListFor, markChatLeft, migrateChat, registerTelegramChat } from "@/lib/telegram/groups";
import { recordGroupError, recordGroupEvent } from "@/lib/telegram/diagnostics";

interface TgChat {
  id: number;
  type: string;
  title?: string;
}
interface TgUser {
  id: number;
  is_bot?: boolean;
  username?: string;
}
interface TelegramUpdate {
  message?: {
    text?: string;
    chat?: TgChat;
    from?: TgUser;
    new_chat_members?: TgUser[];
    left_chat_member?: TgUser;
    new_chat_title?: string;
    group_chat_created?: boolean;
    supergroup_chat_created?: boolean;
    migrate_to_chat_id?: number;
  };
  my_chat_member?: {
    chat: TgChat;
    from: TgUser;
    new_chat_member: { status: string; user: TgUser };
  };
}

const isGroup = (c?: TgChat) => c?.type === "group" || c?.type === "supergroup";
const botId = () => Number((process.env.TELEGRAM_BOT_TOKEN ?? "").split(":")[0]) || 0;

/** Guruh hodisalari: bot qo'shildi/chiqarildi, nom o'zgardi, superguruhga aylandi, /imtihon. true — ishlov berildi */
async function handleGroupUpdate(update: TelegramUpdate): Promise<boolean> {
  const mcm = update.my_chat_member;
  if (mcm && isGroup(mcm.chat)) {
    const st = mcm.new_chat_member.status;
    recordGroupEvent(`«${mcm.chat.title ?? mcm.chat.id}»: bot holati — ${st}`);
    if (st === "left" || st === "kicked") await markChatLeft(String(mcm.chat.id));
    else if (st === "member" || st === "administrator") await registerTelegramChat({ chatId: String(mcm.chat.id), title: mcm.chat.title ?? "", addedByTgId: String(mcm.from.id) });
    return true;
  }
  const m = update.message;
  if (!m || !isGroup(m.chat)) return false;
  const chatId = String(m.chat!.id);
  const me = botId();
  recordGroupEvent(`«${m.chat!.title ?? chatId}»: ${m.new_chat_members ? "yangi a'zo" : m.text ? "xabar" : "xizmat xabari"}`);
  if (m.migrate_to_chat_id) await migrateChat(chatId, String(m.migrate_to_chat_id));
  else if (m.new_chat_members?.some((u) => u.id === me) || m.group_chat_created || m.supergroup_chat_created)
    await registerTelegramChat({ chatId, title: m.chat!.title ?? "", addedByTgId: m.from ? String(m.from.id) : null });
  else if (m.left_chat_member?.id === me) await markChatLeft(chatId);
  else if (m.new_chat_title) await registerTelegramChat({ chatId, title: m.new_chat_title, renamed: true });
  else {
    const command = (m.text ?? "").trim().split(/\s+/)[0].split("@")[0].toLowerCase();
    // Bot qo'shilgani haqidagi hodisa yetmagan bo'lsa — birinchi xabarda ro'yxatga olinadi; /ulash — ustoz faollashtiradi
    await ensureChatFromMessage({ chatId, title: m.chat!.title ?? "", fromTgId: m.from && !m.from.is_bot ? String(m.from.id) : null, command: command === "/ulash" });
    if (command === "/imtihon" || command === "/imtihonlar") await sendTelegramMessage(chatId, await examListFor(chatId));
  }
  return true;
}

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://itxiva.uz").replace(/\/$/, "");

const HELP = [
  "<b>ITXiva bildirishnomalar boti</b>",
  "",
  "Bu bot sizga dars, vazifa, coin va do'kon haqidagi xabarlarni yuboradi.",
  "",
  "<b>Buyruqlar</b>",
  "/status — hisob ulangan-ulanmaganini ko'rish",
  "/stop — bildirishnomalarni to'xtatish (hisobni uzish)",
  "/help — shu yordam",
  "",
  `Ulash: saytda <b>Profil → Telegram</b> bo'limidagi “Telegram'ni ulash” tugmasini bosing.`,
].join("\n");

function secretMatches(received: string | null): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  // Faqat Telegram biladigan maxfiy sarlavha: begona so'rovlar rad etiladi
  if (!secretMatches(req.headers.get("x-telegram-bot-api-secret-token"))) {
    return NextResponse.json({ error: "Ruxsat berilmagan" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  try {
    if (await handleGroupUpdate(update)) return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram group update error:", error);
    recordGroupError(error);
    return NextResponse.json({ ok: true });
  }

  const message = update.message;
  const chat = message?.chat;
  const text = message?.text?.trim();
  // Faqat shaxsiy chat: guruhga qo'shilgan bot hech kimning hisobini bog'lamaydi
  if (!chat || chat.type !== "private" || !text) return NextResponse.json({ ok: true });

  const chatId = String(chat.id);
  const [rawCommand, ...args] = text.split(/\s+/);
  const command = rawCommand.split("@")[0].toLowerCase();

  try {
    if (command === "/start" && args[0]) {
      const result = await consumeTelegramLinkToken(args[0], { id: chatId, username: message?.from?.username });
      if (result.ok) {
        await sendTelegramMessage(
          chatId,
          `✅ <b>Hisobingiz ulandi</b>\n${escapeHtml(result.fullName)} (${result.role === "mentor" ? "mentor" : "o'quvchi"})\n\nEndi bildirishnomalar shu yerga keladi. Qaysi xabarlar kelishini saytdagi profilingizda sozlashingiz mumkin.${
            result.rewarded > 0 ? `\n\n🎁 Ulaganingiz uchun <b>+${result.rewarded} coin</b>!` : ""
          }`,
          SITE_URL.startsWith("https://") ? { text: "Profilni ochish", url: `${SITE_URL}/profile` } : null
        );
      } else {
        await sendTelegramMessage(
          chatId,
          result.reason === "expired"
            ? "⌛ Havola muddati tugagan (10 daqiqa). Saytdagi profilingizdan “Telegram'ni ulash” tugmasini qayta bosing."
            : "❌ Havola yaroqsiz yoki allaqachon ishlatilgan. Saytdagi profilingizdan “Telegram'ni ulash” tugmasini qayta bosing."
        );
      }
    } else if (command === "/start" || command === "/help") {
      await sendTelegramMessage(chatId, HELP);
    } else if (command === "/status") {
      await connectToDatabase();
      const user = await User.findOne({ "telegram.chatId": chatId }).select("fullName role login").lean();
      await sendTelegramMessage(
        chatId,
        user
          ? `🟢 <b>Ulangan</b>\n${escapeHtml(user.fullName)} (@${escapeHtml(user.login)}) — ${user.role === "mentor" ? "mentor" : "o'quvchi"}`
          : "⚪️ <b>Ulanmagan</b>\nSaytdagi profilingizdan “Telegram'ni ulash” tugmasini bosing."
      );
    } else if (command === "/stop") {
      await connectToDatabase();
      const res = await User.updateMany({ "telegram.chatId": chatId }, { $set: { "telegram.chatId": null, "telegram.linkedAt": null } });
      await sendTelegramMessage(
        chatId,
        res.modifiedCount > 0 ? "🔕 Hisob uzildi. Bildirishnomalar endi kelmaydi." : "Bu chat hech qaysi hisobga ulanmagan."
      );
    } else {
      await sendTelegramMessage(chatId, "Bu buyruqni tushunmadim. /help ni yuboring.");
    }
  } catch (error) {
    // Telegram xatoda so'rovni qayta-qayta yuboradi — shuning uchun baribir 200 qaytariladi
    console.error("Telegram webhook error:", error);
  }

  return NextResponse.json({ ok: true });
}
