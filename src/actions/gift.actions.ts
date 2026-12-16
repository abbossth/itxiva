"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Gift } from "@/lib/db/models/gift.model";
import { awardCoins } from "@/lib/gamification/award";
import { checkRateLimit } from "@/lib/rate-limit";
import { notify } from "@/lib/notifications/notify";
import { GIFTS_PER_DAY, GIFT_MESSAGE_MAX, giftOf } from "@/lib/gifts";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });

/** O'quvchi boshqa foydalanuvchiga coin evaziga sovg'a yuboradi (coin faqat yuboruvchidan yechiladi) */
export async function sendGiftAction(toId: string, giftId: string, message?: string): Promise<Result<{ balance: number }>> {
  try {
    const me = await getCurrentUser();
    if (!me || me.mustChangePassword) return fail("Tizimga kiring");
    if (me.role !== "student") return fail("Sovg'ani o'quvchilar yuboradi");
    if (typeof toId !== "string" || !mongoose.isValidObjectId(toId) || toId === me.userId) return fail("Oluvchi topilmadi");
    const gift = giftOf(giftId);
    if (!gift) return fail("Bunday sovg'a yo'q");
    const text = typeof message === "string" ? message.replace(/\s+/g, " ").trim().slice(0, GIFT_MESSAGE_MAX) : "";
    const rate = checkRateLimit(`gift_${me.userId}`, 10, 60_000);
    if (!rate.allowed) return fail("Juda tez — birozdan keyin urinib ko'ring");
    await connectToDatabase();
    const to = await User.findById(toId).select("fullName chatBlocked").lean();
    if (!to) return fail("Oluvchi topilmadi");
    if ((to.chatBlocked ?? []).some((b) => String(b) === me.userId)) return fail("Bu foydalanuvchi sizdan sovg'a qabul qilmaydi");
    const today = await Gift.countDocuments({ fromId: me.userId, createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
    if (today >= GIFTS_PER_DAY) return fail(`Bir kunda ko'pi bilan ${GIFTS_PER_DAY} ta sovg'a yuborish mumkin`);

    const paid = await awardCoins({
      studentId: me.userId,
      coin: -gift.price,
      xp: 0,
      type: "purchase",
      description: `Sovg'a: ${gift.emoji} ${gift.title} — ${to.fullName}`,
      // Ikki marta bosilsa ham bir marta yechiladi (5 soniya oynasi)
      idempotencyKey: `gift:${me.userId}:${toId}:${gift.id}:${Math.floor(Date.now() / 5_000)}`,
    });
    if (!paid.ok) return fail(paid.reason === "insufficient" ? `Balansingizda yetarli coin yo'q (${gift.price} coin kerak)` : "Foydalanuvchi topilmadi");
    if (paid.applied) {
      await Gift.create({ fromId: me.userId, toId, gift: gift.id, coins: gift.price, message: text });
      notify(toId, "gift_received", { fromName: me.fullName, giftEmoji: gift.emoji, giftTitle: gift.title, message: text || undefined, toId });
    }
    const u = await User.findById(me.userId).select("spendableBalance").lean();
    revalidatePath(`/u/${toId}`);
    return { success: true, data: { balance: u?.spendableBalance ?? 0 } };
  } catch (err) {
    console.error("Gift error:", err);
    return fail("Sovg'ani yuborib bo'lmadi");
  }
}
