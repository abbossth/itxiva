"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { getCurrentUser, requireStudent } from "@/lib/auth/guards";
import { awardCoins } from "@/lib/gamification/award";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAppSettings } from "@/lib/settings";
import { PREMIUM_DAYS, cleanStyle, daysLeft, isPremium, mergeStyle, storedStyle, type PremiumStyle } from "@/lib/premium";
import { cleanLook, gameLook, type GameLook } from "@/lib/character/catalog";
import type { ActionResult } from "./auth.actions";

export interface MyPremium {
  active: boolean;
  until: string | null;
  daysLeft: number;
  style: PremiumStyle;
  balance: number;
  price: number;
  /** O'z personaji (jonli o'yin aurasi ko'rinishi uchun) */
  look: GameLook | null;
}

async function load(userId: string): Promise<MyPremium | null> {
  const [u, settings] = await Promise.all([User.findById(userId).select("premiumUntil premiumStyle spendableBalance character level").lean(), getAppSettings()]);
  if (!u) return null;
  const until = u.premiumUntil ? new Date(u.premiumUntil).toISOString() : null;
  const lvl = Math.max(1, u.level ?? 1);
  const raw = (u.character?.look ?? null) as Record<string, unknown> | null;
  const look = gameLook(cleanLook(raw, u.character?.owned ?? [], lvl, u.character?.power ?? 0, raw?.color), lvl);
  return { active: isPremium(until), until, daysLeft: daysLeft(until), style: cleanStyle(u.premiumStyle), balance: u.spendableBalance ?? 0, price: settings.premiumPrice, look };
}

export async function getMyPremiumAction(): Promise<MyPremium | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  await connectToDatabase();
  return load(user.userId);
}

/** IT Xiva Premium: 1 oy — coin evaziga (faol bo'lsa — muddati uzayadi) */
export async function buyPremiumAction(): Promise<ActionResult<MyPremium>> {
  const session = await requireStudent();
  const rate = checkRateLimit(`premium_${session.userId}`, 5, 60_000);
  if (!rate.allowed) return { success: false, message: `Juda ko'p urinish. ${rate.resetInSeconds} soniyadan keyin` };
  await connectToDatabase();
  const u = await User.findById(session.userId).select("premiumUntil").lean();
  if (!u) return { success: false, message: "Foydalanuvchi topilmadi" };
  const price = (await getAppSettings()).premiumPrice;
  const paid = await awardCoins({
    studentId: session.userId,
    coin: -price,
    xp: 0,
    type: "purchase",
    description: `IT Xiva Premium — ${PREMIUM_DAYS} kun`,
    // Ikki marta bosilsa ham bir marta yechiladi (10 soniya oynasi)
    idempotencyKey: `premium:${session.userId}:${Math.floor(Date.now() / 10_000)}`,
  });
  if (!paid.ok) return { success: false, message: paid.reason === "insufficient" ? `Balansingizda yetarli coin yo'q (${price} coin kerak)` : "Foydalanuvchi topilmadi" };
  // Faqat haqiqatda to'langanda va bazadagi joriy muddatdan uzaytiriladi (takroriy bosish bepul 30 kun bermasin,
  // ikki xarid bir vaqtda kelsa ham ikkalasi qo'shiladi)
  if (paid.applied) {
    const now = new Date();
    await User.updateOne(
      { _id: session.userId },
      [{ $set: { premiumUntil: { $add: [{ $max: [now, { $ifNull: ["$premiumUntil", now] }] }, PREMIUM_DAYS * 86_400_000] } } }],
      { updatePipeline: true }
    );
  }
  const next = await load(session.userId);
  revalidatePath("/premium");
  return next ? { success: true, data: next } : { success: false, message: "Foydalanuvchi topilmadi" };
}

/** Premium uslubi: shrift, belgi, ism rangi/effekti, xabar foni, aura (faqat Premium faol bo'lsa) */
export async function setPremiumStyleAction(style: Partial<PremiumStyle>): Promise<ActionResult<MyPremium>> {
  const session = await requireStudent();
  await connectToDatabase();
  const u = await User.findById(session.userId).select("premiumUntil premiumStyle").lean();
  if (!u) return { success: false, message: "Foydalanuvchi topilmadi" };
  if (!isPremium(u.premiumUntil)) return { success: false, message: "Bu imkoniyat IT Xiva Premium uchun" };
  const next = mergeStyle(cleanStyle(u.premiumStyle), style ?? {});
  await User.updateOne({ _id: session.userId }, { $set: { premiumStyle: storedStyle(next) } });
  const me = await load(session.userId);
  return me ? { success: true, data: me } : { success: false, message: "Foydalanuvchi topilmadi" };
}
