"use server";

import mongoose from "mongoose";
import { requireAuth } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { ChatMessage } from "@/lib/db/models/chat.model";
import { ensureGeneralRoom, ensureGroupRoom, postChatMessage } from "@/lib/chat/core";
import { BIRTHDAY_GIFTS, todaysBirthdays } from "@/lib/birthdays";
import { awardCoins } from "@/lib/gamification/award";
import { dateFromKey, toDateKey } from "@/lib/schedule";
import { checkRateLimit } from "@/lib/rate-limit";

type Result = { success: true; message: string } | { success: false; error: string };

/**
 * Tug'ilgan kun egasini tabriklash (kuniga bir marta): guruhdoshi — guruh chatida, boshqa sinf/guruh o'quvchisi —
 * umumiy chatda, o'z nomidan. Ixtiyoriy coin sovg'asi (5–30): o'quvchi balansidan o'tkaziladi, ustoz sovg'asi —
 * ustoz nomidan beriladi.
 */
export async function congratulateBirthdayAction(personId: string, coins = 0): Promise<Result> {
  const session = await requireAuth();
  if (!mongoose.isValidObjectId(personId) || personId === session.userId) return { success: false, error: "Topilmadi" };
  const gift = Math.round(Number(coins) || 0);
  if (gift !== 0 && !BIRTHDAY_GIFTS.includes(gift)) return { success: false, error: "Sovg'a miqdori noto'g'ri" };
  const rate = checkRateLimit(`bday_${session.userId}`, 10, 60_000);
  if (!rate.allowed) return { success: false, error: "Juda tez. Birozdan keyin urinib ko'ring" };
  await connectToDatabase();
  const person = (await todaysBirthdays()).find((p) => p.id === personId);
  if (!person) return { success: false, error: "Bugun uning tug'ilgan kuni emas" };

  const sameGroup = session.role === "mentor" || (Boolean(person.groupId) && session.groupId === person.groupId);
  const room = sameGroup && person.groupId ? await ensureGroupRoom(person.groupId) : await ensureGeneralRoom();
  const first = person.name.split(" ")[0] || person.name;
  const base = `🎉 Tug'ilgan kuning bilan, ${first}! 🎂`;
  const already = await ChatMessage.exists({ roomId: room._id, senderId: session.userId, text: { $regex: `^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}` }, createdAt: { $gte: dateFromKey(toDateKey()) } });
  if (already) return { success: true, message: "Siz bugun allaqachon tabrikladingiz" };

  // Sovg'a: avval o'quvchi balansidan yechiladi (yetmasa — tabrik ham yuborilmaydi)
  const day = toDateKey();
  const key = `bday-gift:${day}:${session.userId}:${personId}`;
  if (gift > 0 && session.role === "student") {
    const paid = await awardCoins({
      studentId: session.userId,
      coin: -gift,
      xp: 0,
      type: "purchase",
      description: `Tug'ilgan kun sovg'asi: ${person.name}`,
      referenceId: personId,
      idempotencyKey: `${key}:out`,
    });
    if (!paid.ok) return { success: false, error: paid.reason === "insufficient" ? "Balansingizda yetarli coin yo'q" : "Coin yechib bo'lmadi" };
  }
  const text = gift > 0 ? `${base} Baxt, sog'lik va yangi yutuqlar tilayman! 🎁 +${gift} coin sovg'a` : `${base} Baxt, sog'lik va yangi yutuqlar tilayman!`;
  const r = await postChatMessage(room._id, { userId: session.userId, role: session.role, groupId: session.groupId ?? null, fullName: session.fullName }, { text });
  if (!r.ok) {
    if (gift > 0 && session.role === "student") {
      await awardCoins({ studentId: session.userId, coin: gift, xp: 0, type: "adjustment", description: "Tug'ilgan kun sovg'asi qaytarildi", idempotencyKey: `${key}:back` });
    }
    return { success: false, error: r.error };
  }
  if (gift > 0) {
    const reason = `🎁 ${session.fullName} tug'ilgan kuningiz bilan tabrikladi`;
    await awardCoins({ studentId: personId, coin: gift, xp: 0, type: "bonus", description: reason, referenceId: session.userId, idempotencyKey: `${key}:in`, notifyReason: reason });
  }
  return {
    success: true,
    message: gift > 0 ? `Tabrigingiz va ${gift} coin sovg'angiz yuborildi 🎉` : sameGroup ? "Tabrigingiz guruh chatiga yuborildi 🎉" : "Tabrigingiz umumiy chatga yuborildi 🎉",
  };
}
