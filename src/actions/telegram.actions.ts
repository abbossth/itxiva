"use server";

import { z } from "zod";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { TELEGRAM_LINK_REWARD, rewardTelegramLink, telegramRewardKey } from "@/lib/telegram/reward";
import { requireAuth, requireMentor } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/rate-limit";
import { callTelegram, getBotUsername, isTelegramConfigured } from "@/lib/telegram/api";
import mongoose from "mongoose";
import { Group } from "@/lib/db/models/group.model";
import { AuditLog } from "@/lib/db/models/audit-log.model";
import { TelegramChat } from "@/lib/db/models/telegram-chat.model";
import { groupShortName } from "@/lib/group-name";
import { listTelegramChats, sendWelcome, type TelegramChatRow } from "@/lib/telegram/groups";
import { telegramCommunity, type TelegramCommunity } from "@/lib/telegram/community";
import { fixTelegramWebhook, getTelegramDiagnostics, type TelegramDiagnostics } from "@/lib/telegram/diagnostics";
import { createTelegramLinkToken, unlinkTelegram, LINK_TOKEN_TTL_MS } from "@/lib/telegram/link";
import { isNotificationType, notificationsForRole } from "@/lib/notifications/types";
import { ActionResult } from "./auth.actions";

export interface TelegramStatus {
  /** Serverda bot sozlanganmi (token va username bor) */
  available: boolean;
  linked: boolean;
  username: string | null;
  linkedAt: string | null;
  prefs: Record<string, boolean>;
  /** O'quvchi uchun: ulagani uchun bir martalik coin, olinganmi */
  reward: { amount: number; received: boolean } | null;
  /** Nechta o'quvchi ulagan — ulash tugmasi yonida ko'rsatiladi (bot sozlanmagan bo'lsa null) */
  community: TelegramCommunity | null;
}

export async function getTelegramStatus(): Promise<TelegramStatus> {
  const session = await requireAuth();
  await connectToDatabase();
  const user = await User.findById(session.userId).select("telegram notificationPrefs groupId").lean();

  const prefs: Record<string, boolean> = {};
  for (const option of notificationsForRole(session.role)) {
    prefs[option.type] = user?.notificationPrefs?.[option.type] !== false;
  }

  // Avvalroq ulab qo'ygan o'quvchi ham mukofotni oladi (kalit bilan — bir marta)
  const linked = Boolean(user?.telegram?.chatId);
  let reward: TelegramStatus["reward"] = null;
  if (session.role === "student") {
    if (linked) await rewardTelegramLink(session.userId);
    const received = await CoinLedger.exists({ studentId: session.userId, idempotencyKey: telegramRewardKey(session.userId) });
    reward = { amount: TELEGRAM_LINK_REWARD, received: Boolean(received) };
  }

  const available = isTelegramConfigured() && Boolean(getBotUsername());
  const community = available ? await telegramCommunity(session.role === "student" ? user?.groupId : null) : null;

  return {
    available,
    linked,
    username: user?.telegram?.username ?? null,
    linkedAt: user?.telegram?.linkedAt ? new Date(user.telegram.linkedAt).toISOString() : null,
    prefs,
    reward,
    community,
  };
}

/** Bir martalik token yaratib, botga olib boradigan havolani qaytaradi */
export async function createTelegramLinkAction(): Promise<ActionResult<{ url: string; expiresInSeconds: number }>> {
  const session = await requireAuth();
  if (!isTelegramConfigured() || !getBotUsername()) {
    return { success: false, message: "Telegram bot hali sozlanmagan" };
  }
  const rate = checkRateLimit(`tg_link_${session.userId}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, message: `Juda ko'p urinish. ${rate.resetInSeconds} soniyadan keyin urinib ko'ring` };
  }

  const token = await createTelegramLinkToken(session.userId);
  return {
    success: true,
    data: { url: `https://t.me/${getBotUsername()}?start=${token}`, expiresInSeconds: LINK_TOKEN_TTL_MS / 1000 },
  };
}

export async function unlinkTelegramAction(): Promise<ActionResult> {
  const session = await requireAuth();
  await unlinkTelegram(session.userId);
  return { success: true, message: "Telegram uzildi" };
}

const prefSchema = z.object({ type: z.string(), enabled: z.boolean() });

export async function setNotificationPrefAction(input: unknown): Promise<ActionResult> {
  const session = await requireAuth();
  const parsed = prefSchema.safeParse(input);
  // Faqat o'z roliga tegishli turlarni o'zgartirish mumkin
  const allowed = notificationsForRole(session.role).map((o) => o.type as string);
  if (!parsed.success || !isNotificationType(parsed.data.type) || !allowed.includes(parsed.data.type)) {
    return { success: false, message: "Noto'g'ri sozlama" };
  }

  await connectToDatabase();
  // Butun obyekt yoziladi: maydon hali yo'q yoki null bo'lgan eski hisoblarda ham ishlaydi
  const user = await User.findById(session.userId).select("notificationPrefs").lean();
  await User.updateOne(
    { _id: session.userId },
    { $set: { notificationPrefs: { ...(user?.notificationPrefs ?? {}), [parsed.data.type]: parsed.data.enabled } } }
  );
  return { success: true };
}

// ---------- Telegram guruhlari (ustoz) ----------

export interface TelegramGroupsOverview {
  available: boolean;
  botUsername: string | null;
  chats: TelegramChatRow[];
  groups: { id: string; label: string }[];
}

export async function getTelegramGroupsAction(): Promise<TelegramGroupsOverview> {
  await requireMentor();
  await connectToDatabase();
  const groups = await Group.find({ isActive: { $ne: false } }).select("name shortName grade").sort({ grade: 1, name: 1 }).lean();
  return {
    available: isTelegramConfigured(),
    botUsername: getBotUsername() || null,
    chats: await listTelegramChats(),
    groups: groups.map((g) => ({ id: String(g._id), label: groupShortName(g) })),
  };
}

/** Guruhni tanlash (umumiy / o'quv guruhi) va faollashtirish: faollashganda — salom xabari */
export async function setTelegramChatAction(input: { id: string; target: string; active: boolean }): Promise<ActionResult> {
  const mentor = await requireMentor();
  if (!mongoose.isValidObjectId(input?.id)) return { success: false, message: "Topilmadi" };
  await connectToDatabase();
  const chat = await TelegramChat.findById(input.id);
  if (!chat || chat.status === "left") return { success: false, message: "Topilmadi" };
  const target = String(input.target ?? "");
  if (target === "general") {
    chat.kind = "general";
    chat.groupId = null;
  } else if (mongoose.isValidObjectId(target) && (await Group.exists({ _id: target }))) {
    chat.kind = "group";
    chat.groupId = new mongoose.Types.ObjectId(target);
  } else if (input.active) {
    return { success: false, message: "Avval guruhni tanlang" };
  } else {
    chat.kind = "none";
    chat.groupId = null;
  }
  const activating = input.active && chat.status !== "active";
  chat.status = input.active ? "active" : "pending";
  if (activating) chat.activatedAt = new Date();
  await chat.save();
  await AuditLog.create({ actorId: mentor.userId, action: "TELEGRAM_GROUP_SET", details: { chatId: chat.chatId, title: chat.title, kind: chat.kind, groupId: chat.groupId, active: input.active } });
  if (activating) await sendWelcome(chat.toObject());
  return { success: true, message: activating ? "Faollashtirildi — guruhga salom xabari yuborildi" : "Saqlandi" };
}

/** Sinov xabari: bot yoza oladimi */
export async function testTelegramChatAction(id: string): Promise<ActionResult> {
  await requireMentor();
  if (!mongoose.isValidObjectId(id)) return { success: false, message: "Topilmadi" };
  const rate = checkRateLimit(`tg_group_test_${id}`, 3, 60_000);
  if (!rate.allowed) return { success: false, message: "Juda tez — birozdan keyin" };
  await connectToDatabase();
  const chat = await TelegramChat.findById(id).lean();
  if (!chat || chat.status !== "active") return { success: false, message: "Avval faollashtiring" };
  const ok = await sendWelcome(chat);
  return ok ? { success: true, message: "Yuborildi" } : { success: false, message: "Yuborib bo'lmadi — bot guruhda bormi va yozishga ruxsati bormi?" };
}

/** Ro'yxatdan olib tashlash (bot guruhdan ham chiqadi) */
export async function removeTelegramChatAction(id: string): Promise<ActionResult> {
  const mentor = await requireMentor();
  if (!mongoose.isValidObjectId(id)) return { success: false, message: "Topilmadi" };
  await connectToDatabase();
  const chat = await TelegramChat.findById(id).lean();
  if (!chat) return { success: false, message: "Topilmadi" };
  await callTelegram("leaveChat", { chat_id: chat.chatId });
  await TelegramChat.updateOne({ _id: chat._id }, { $set: { status: "left" } });
  await AuditLog.create({ actorId: mentor.userId, action: "TELEGRAM_GROUP_REMOVE", details: { chatId: chat.chatId, title: chat.title } });
  return { success: true, message: "Bot guruhdan chiqdi" };
}

/** Bot holati: webhook, hodisalar, oxirgi xato (sababni loglarsiz ko'rish uchun) */
export async function getTelegramDiagnosticsAction(): Promise<TelegramDiagnostics> {
  await requireMentor();
  return getTelegramDiagnostics();
}

/** Webhook'ni to'g'rilash: shu sayt manzili va guruh hodisalari (my_chat_member) */
export async function fixTelegramWebhookAction(): Promise<ActionResult> {
  const mentor = await requireMentor();
  const r = await fixTelegramWebhook();
  if (r.ok) {
    await connectToDatabase();
    await AuditLog.create({ actorId: mentor.userId, action: "TELEGRAM_WEBHOOK_FIX", details: {} });
  }
  return { success: r.ok, message: r.message };
}
