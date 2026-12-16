"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Gift, GiftStock } from "@/lib/db/models/gift.model";
import { awardCoins } from "@/lib/gamification/award";
import { checkRateLimit } from "@/lib/rate-limit";
import { notify } from "@/lib/notifications/notify";
import { GIFTS_PER_DAY, GIFT_MESSAGE_MAX, giftOf } from "@/lib/gifts";
import { ChatRoom } from "@/lib/db/models/chat.model";
import { dmKeyOf, postChatMessage } from "@/lib/chat/core";
import { refusing } from "@/lib/chat/privacy";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });

/**
 * O'quvchi coin evaziga sovg'a sotib oladi va boshqaga (yoki o'ziga) beradi. Coin faqat sotib oluvchidan yechiladi.
 * Ismi bilan yuborilsa — oluvchining shaxsiy chatiga yuboruvchidan xabar boradi; anonim bo'lsa — faqat bildirishnoma.
 */
export async function sendGiftAction(toId: string, giftId: string, message?: string, anonymous?: boolean): Promise<Result<{ balance: number }>> {
  try {
    const me = await getCurrentUser();
    if (!me || me.mustChangePassword) return fail("Tizimga kiring");
    if (me.role !== "student") return fail("Sovg'ani o'quvchilar yuboradi");
    if (typeof toId !== "string" || !mongoose.isValidObjectId(toId)) return fail("Oluvchi topilmadi");
    const self = toId === me.userId;
    const anon = anonymous === true && !self;
    const gift = giftOf(giftId);
    if (!gift) return fail("Bunday sovg'a yo'q");
    const text = typeof message === "string" ? message.replace(/\s+/g, " ").trim().slice(0, GIFT_MESSAGE_MAX) : "";
    const rate = checkRateLimit(`gift_${me.userId}`, 10, 60_000);
    if (!rate.allowed) return fail("Juda tez — birozdan keyin urinib ko'ring");
    await connectToDatabase();
    const to = await User.findById(toId).select("fullName chatBlocked").lean();
    if (!to) return fail("Oluvchi topilmadi");
    if (!self && (to.chatBlocked ?? []).some((b) => String(b) === me.userId)) return fail("Bu foydalanuvchi sizdan sovg'a qabul qilmaydi");
    const today = await Gift.countDocuments({ fromId: me.userId, createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
    if (today >= GIFTS_PER_DAY) return fail(`Bir kunda ko'pi bilan ${GIFTS_PER_DAY} ta sovg'a yuborish mumkin`);

    // Sanoqli sovg'a: avval nusxa band qilinadi (tugagan bo'lsa — rad), to'lov o'tmasa — qaytariladi
    let no: number | null = null;
    if (gift.limit) {
      await GiftStock.updateOne({ _id: gift.id }, { $setOnInsert: { sold: 0 } }, { upsert: true });
      const st = await GiftStock.findOneAndUpdate({ _id: gift.id, sold: { $lt: gift.limit } }, { $inc: { sold: 1 } }, { returnDocument: "after" }).lean();
      if (!st) return fail("Bu sanoqli sovg'a tugadi");
      no = st.sold;
    }
    const release = () => (gift.limit ? GiftStock.updateOne({ _id: gift.id }, { $inc: { sold: -1 } }) : null);

    const paid = await awardCoins({
      studentId: me.userId,
      coin: -gift.price,
      xp: 0,
      type: "purchase",
      description: `Sovg'a: ${gift.emoji} ${gift.title}${no ? ` #${no}` : ""} — ${self ? "o'zimga" : to.fullName}`,
      // Ikki marta bosilsa ham bir marta yechiladi (5 soniya oynasi)
      idempotencyKey: `gift:${me.userId}:${toId}:${gift.id}:${Math.floor(Date.now() / 5_000)}`,
    });
    if (!paid.ok || !paid.applied) await release();
    if (!paid.ok) return fail(paid.reason === "insufficient" ? `Balansingizda yetarli coin yo'q (${gift.price} coin kerak)` : "Foydalanuvchi topilmadi");
    if (paid.applied) {
      await Gift.create({ fromId: me.userId, toId, gift: gift.id, coins: gift.price, message: text, no, anonymous: anon });
      const title = no ? `${gift.title} #${no}` : gift.title;
      const posted = !self && !anon ? await giftChat(me, toId, `🎁 Sizga sovg'a yubordim: ${gift.emoji} ${title}${text ? `\n«${text}»` : ""}`) : false;
      // Chatga xabar borgan bo'lsa — chat bildirishnomasi yetarli (ikki marta bezovta qilinmaydi)
      if (!self && !posted) notify(toId, "gift_received", { fromName: anon ? "Anonim" : me.fullName, giftEmoji: gift.emoji, giftTitle: title, message: text || undefined, toId });
    }
    const u = await User.findById(me.userId).select("spendableBalance").lean();
    revalidatePath(`/u/${toId}`);
    return { success: true, data: { balance: u?.spendableBalance ?? 0 } };
  } catch (err) {
    console.error("Gift error:", err);
    return fail("Sovg'ani yuborib bo'lmadi");
  }
}

/** Sovg'a haqida yuboruvchidan oluvchiga shaxsiy xabar (yangi suhbat — oluvchining «kim yoza oladi» sozlamasi bo'yicha) */
async function giftChat(me: { userId: string; role: "mentor" | "student"; groupId?: string | null; fullName: string }, toId: string, text: string): Promise<boolean> {
  try {
    const v = { userId: me.userId, role: me.role, groupId: me.groupId ?? null, fullName: me.fullName };
    const key = dmKeyOf(me.userId, toId);
    if (!(await ChatRoom.exists({ dmKey: key })) && (await refusing([toId], v, "dm")).has(toId)) return false;
    const room = await ChatRoom.findOneAndUpdate(
      { dmKey: key },
      { $setOnInsert: { kind: "dm", dmKey: key, members: [new mongoose.Types.ObjectId(me.userId), new mongoose.Types.ObjectId(toId)] } },
      { upsert: true, returnDocument: "after" }
    ).lean();
    if (!room) return false;
    return (await postChatMessage(String(room._id), v, { text })).ok;
  } catch (err) {
    console.error("Gift chat error:", err);
    return false;
  }
}

/** Oluvchi sovg'ani profilida yashiradi yoki qayta ko'rsatadi */
export async function setGiftHiddenAction(giftId: string, hidden: boolean): Promise<Result<{ hidden: boolean }>> {
  try {
    const me = await getCurrentUser();
    if (!me) return fail("Tizimga kiring");
    if (typeof giftId !== "string" || !mongoose.isValidObjectId(giftId) || typeof hidden !== "boolean") return fail("Sovg'a topilmadi");
    await connectToDatabase();
    const r = await Gift.updateOne({ _id: giftId, toId: me.userId }, { $set: { hidden } });
    if (r.matchedCount === 0) return fail("Sovg'a topilmadi");
    revalidatePath(`/u/${me.userId}`);
    return { success: true, data: { hidden } };
  } catch (err) {
    console.error("Gift hide error:", err);
    return fail("Saqlab bo'lmadi");
  }
}
