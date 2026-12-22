"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/guards";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { Gift, GiftMarketLog, GiftStock } from "@/lib/db/models/gift.model";
import { awardCoins } from "@/lib/gamification/award";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendSystemDirect } from "@/lib/chat/direct";
import { groupShortName } from "@/lib/group-name";
import { formatDateUz } from "@/lib/utils";
import { GIFTS, MARKET_HOLD_MS, MARKET_LISTINGS_PER_DAY, giftOf, isSellable, isTreasure, sellerShare } from "@/lib/gifts";

// «Sovg'a bozori»: sanoqli sovg'ani boshqa o'quvchiga sotish. Narx — katalogdagi narx; xaridor to'liq to'laydi,
// sotuvchiga 80%, 20% — tizim komissiyasi (hech kimga o'tmaydi). Sovg'ani olgandan keyin 3 kun sotib bo'lmaydi,
// kuniga ko'pi bilan 3 ta sotuvga qo'yish. Sotib olish band qilish (lockBuyer) orqali: ikki kishi bir vaqtda ololmaydi,
// to'lov va sotuvchiga pul idempotent kalit bilan — takror bosish ikki marta yechmaydi.

type Result<T> = { success: true; data: T } | { success: false; error: string };
const fail = (error: string): { success: false; error: string } => ({ success: false, error });

const SELLABLE_IDS = GIFTS.filter(isSellable).map((g) => g.id);
const heldSince = (g: { ownedSince?: Date | null; createdAt: Date }) => new Date(g.ownedSince ?? g.createdAt);

export interface MarketListing {
  id: string;
  gift: string;
  no: number | null;
  price: number;
  sellerId: string;
  sellerName: string;
  sellerGroup: string | null;
  listedAt: string;
  mine: boolean;
  resales: number;
}

export interface MySellable {
  id: string;
  gift: string;
  no: number | null;
  price: number;
  /** Sotilsa qo'lga tegadigan (80%) */
  get: number;
  listed: boolean;
  /** 3 kunlik kutish tugaydigan vaqt (hali sotib bo'lmasa) */
  availableAt: string | null;
}

export interface MarketData {
  listings: MarketListing[];
  mine: MySellable[];
  listedToday: number;
  balance: number | null;
  /** Do'konda hali qolgan noyob sovg'alar: id → qolgan soni */
  stock: Record<string, number>;
  me: string;
  isStudent: boolean;
  /** Ustozga: sotuvlar va komissiya */
  stats: { sales: number; volume: number; fees: number; recent: { gift: string; no: number | null; seller: string; buyer: string; price: number; fee: number; at: string }[] } | null;
}

export async function getGiftMarketAction(): Promise<Result<MarketData>> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return fail("Tizimga kiring");
  await connectToDatabase();
  const student = s.role === "student";
  const since = new Date(Date.now() - 86_400_000);
  // Qoida torayganda sotuvda qolib ketgan (endi sotilmaydigan) sovg'alar sotuvdan olinadi
  await Gift.updateMany({ listedAt: { $ne: null }, lockBuyer: null, gift: { $nin: SELLABLE_IDS } }, { $set: { listedAt: null } });
  const [rows, mineRows, listedToday, me, stockRows] = await Promise.all([
    Gift.find({ listedAt: { $ne: null } }).sort({ listedAt: -1 }).limit(200).lean(),
    student ? Gift.find({ toId: s.userId, gift: { $in: SELLABLE_IDS } }).sort({ createdAt: -1 }).lean() : [],
    student ? GiftMarketLog.countDocuments({ sellerId: s.userId, kind: "list", createdAt: { $gt: since } }) : 0,
    student ? User.findById(s.userId).select("spendableBalance").lean() : null,
    GiftStock.find({ _id: { $in: GIFTS.filter(isTreasure).map((g) => g.id) } }).lean(),
  ]);
  const sellers = await User.find({ _id: { $in: rows.map((r) => r.toId) } }).select("fullName groupId").lean();
  const groups = new Map(
    (await Group.find({ _id: { $in: sellers.flatMap((u) => (u.groupId ? [String(u.groupId)] : [])) } }).select("name shortName").lean()).map((g) => [String(g._id), groupShortName(g)])
  );
  const byId = new Map(sellers.map((u) => [String(u._id), u]));
  const listings = rows.flatMap((r): MarketListing[] => {
    const def = giftOf(r.gift);
    const u = byId.get(String(r.toId));
    if (!def || !u || !r.listedAt) return [];
    return [
      {
        id: String(r._id),
        gift: def.id,
        no: r.no ?? null,
        price: def.price,
        sellerId: String(u._id),
        sellerName: u.fullName,
        sellerGroup: u.groupId ? groups.get(String(u.groupId)) ?? null : null,
        listedAt: new Date(r.listedAt).toISOString(),
        mine: String(u._id) === s.userId,
        resales: r.resales ?? 0,
      },
    ];
  });
  const now = Date.now();
  const mine = mineRows.flatMap((r): MySellable[] => {
    const def = giftOf(r.gift);
    if (!def) return [];
    const free = heldSince(r).getTime() + MARKET_HOLD_MS;
    return [{ id: String(r._id), gift: def.id, no: r.no ?? null, price: def.price, get: sellerShare(def.price), listed: Boolean(r.listedAt), availableAt: free > now ? new Date(free).toISOString() : null }];
  });
  const sold = new Map(stockRows.map((x) => [x._id, x.sold]));
  const stock = Object.fromEntries(GIFTS.filter(isTreasure).map((g) => [g.id, Math.max(0, g.limit! - (sold.get(g.id) ?? 0))]));

  let stats: MarketData["stats"] = null;
  if (s.role === "mentor") {
    const [agg, recent] = await Promise.all([
      GiftMarketLog.aggregate<{ n: number; volume: number; fees: number }>([{ $match: { kind: "sale" } }, { $group: { _id: null, n: { $sum: 1 }, volume: { $sum: "$price" }, fees: { $sum: "$fee" } } }]),
      GiftMarketLog.find({ kind: "sale" }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    const names = new Map(
      (await User.find({ _id: { $in: recent.flatMap((r) => [String(r.sellerId), ...(r.buyerId ? [String(r.buyerId)] : [])]) } }).select("fullName").lean()).map((u) => [String(u._id), u.fullName])
    );
    stats = {
      sales: agg[0]?.n ?? 0,
      volume: agg[0]?.volume ?? 0,
      fees: agg[0]?.fees ?? 0,
      recent: recent.map((r) => ({
        gift: r.gift,
        no: r.no ?? null,
        seller: names.get(String(r.sellerId)) ?? "—",
        buyer: names.get(String(r.buyerId)) ?? "—",
        price: r.price,
        fee: r.fee ?? 0,
        at: new Date(r.createdAt).toISOString(),
      })),
    };
  }
  return { success: true, data: { listings, mine, listedToday, balance: me ? me.spendableBalance ?? 0 : null, stock, me: s.userId, isStudent: student, stats } };
}

function refresh(...userIds: string[]) {
  revalidatePath("/market");
  for (const id of userIds) revalidatePath(`/u/${id}`);
}

/** Sanoqli sovg'ani sotuvga qo'yish (narx — katalogdagi narx) */
export async function listGiftAction(giftDocId: string): Promise<Result<{ listedToday: number }>> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return fail("Tizimga kiring");
  if (s.role !== "student") return fail("Sovg'alarni o'quvchilar sotadi");
  if (typeof giftDocId !== "string" || !mongoose.isValidObjectId(giftDocId)) return fail("Sovg'a topilmadi");
  if (!checkRateLimit(`market_${s.userId}`, 20, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  const doc = await Gift.findOne({ _id: giftDocId, toId: s.userId }).lean();
  if (!doc) return fail("Sovg'a topilmadi");
  const def = giftOf(doc.gift);
  if (!def || !isSellable(def)) return fail("Bozorda faqat unikal va noyob sovg'alar (1–10 nusxali) sotiladi");
  if (doc.listedAt) return fail("Bu sovg'a allaqachon sotuvda");
  const free = heldSince(doc).getTime() + MARKET_HOLD_MS;
  if (free > Date.now()) return fail(`Sovg'ani olgandan keyin 3 kun o'tishi kerak — ${formatDateUz(new Date(free).toISOString())} dan sotish mumkin`);
  const listedToday = await GiftMarketLog.countDocuments({ sellerId: s.userId, kind: "list", createdAt: { $gt: new Date(Date.now() - 86_400_000) } });
  if (listedToday >= MARKET_LISTINGS_PER_DAY) return fail(`Bir kunda ko'pi bilan ${MARKET_LISTINGS_PER_DAY} ta sovg'ani sotuvga qo'yish mumkin`);
  const r = await Gift.updateOne({ _id: doc._id, toId: s.userId, listedAt: null, lockBuyer: null }, { $set: { listedAt: new Date() } });
  if (r.modifiedCount === 0) return fail("Sotuvga qo'yib bo'lmadi — sahifani yangilang");
  await GiftMarketLog.create({ kind: "list", giftDocId: doc._id, gift: def.id, no: doc.no ?? null, sellerId: s.userId, price: def.price });
  refresh(s.userId);
  return { success: true, data: { listedToday: listedToday + 1 } };
}

/** Sotuvdan olib qo'yish */
export async function unlistGiftAction(giftDocId: string): Promise<Result<{ ok: true }>> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return fail("Tizimga kiring");
  if (typeof giftDocId !== "string" || !mongoose.isValidObjectId(giftDocId)) return fail("Sovg'a topilmadi");
  await connectToDatabase();
  const doc = await Gift.findOneAndUpdate({ _id: giftDocId, toId: s.userId, listedAt: { $ne: null }, lockBuyer: null }, { $set: { listedAt: null } }).lean();
  if (!doc) return fail("Sovg'a sotuvda emas (yoki hozir sotib olinmoqda)");
  await GiftMarketLog.create({ kind: "unlist", giftDocId: doc._id, gift: doc.gift, no: doc.no ?? null, sellerId: s.userId, price: giftOf(doc.gift)?.price ?? 0 });
  refresh(s.userId);
  return { success: true, data: { ok: true } };
}

/** Sotuvdagi sovg'ani sotib olish: xaridordan to'liq narx, sotuvchiga 80%, 20% — komissiya */
export async function buyListedGiftAction(giftDocId: string): Promise<Result<{ balance: number }>> {
  const s = await getCurrentUser();
  if (!s || s.mustChangePassword) return fail("Tizimga kiring");
  if (s.role !== "student") return fail("Sovg'alarni o'quvchilar sotib oladi");
  if (typeof giftDocId !== "string" || !mongoose.isValidObjectId(giftDocId)) return fail("Sovg'a topilmadi");
  if (!checkRateLimit(`market_${s.userId}`, 20, 60_000).allowed) return fail("Juda tez — birozdan keyin");
  await connectToDatabase();
  const doc = await Gift.findOne({ _id: giftDocId, listedAt: { $ne: null } }).lean();
  if (!doc || !doc.listedAt) return fail("Bu sovg'a endi sotuvda emas");
  if (String(doc.toId) === s.userId) return fail("Bu o'zingizning sovg'angiz");
  const def = giftOf(doc.gift);
  if (!def || !isSellable(def)) return fail("Bu sovg'ani sotib bo'lmaydi");
  const sellerId = String(doc.toId);
  const listedMs = new Date(doc.listedAt).getTime();
  // 1. Band qilish: shu e'londa faqat bitta xaridor
  const claimed = await Gift.findOneAndUpdate({ _id: doc._id, toId: doc.toId, listedAt: doc.listedAt, lockBuyer: null }, { $set: { lockBuyer: new mongoose.Types.ObjectId(s.userId) } }).lean();
  if (!claimed) return fail("Kimdir sizdan oldinroq sotib oldi");
  const seller = await User.findById(sellerId).select("fullName").lean();
  const title = `${def.emoji} ${def.title}${doc.no ? ` #${doc.no}` : ""}`;
  // 2. To'lov
  const paid = await awardCoins({
    studentId: s.userId,
    coin: -def.price,
    xp: 0,
    type: "purchase",
    description: `Sovg'a bozori: ${title} — ${seller?.fullName ?? "o'quvchi"}dan`,
    idempotencyKey: `market:buy:${String(doc._id)}:${listedMs}`,
  });
  if (!paid.ok) {
    await Gift.updateOne({ _id: doc._id, lockBuyer: s.userId }, { $set: { lockBuyer: null } });
    return fail(paid.reason === "insufficient" ? `Balansingizda yetarli coin yo'q (${def.price} coin kerak)` : "Foydalanuvchi topilmadi");
  }
  // 3. Egasi almashadi (sotuvchining tilagi va yashirish belgisi o'chadi)
  await Gift.updateOne(
    { _id: doc._id, lockBuyer: s.userId },
    {
      $set: { toId: new mongoose.Types.ObjectId(s.userId), fromId: doc.toId, listedAt: null, lockBuyer: null, ownedSince: new Date(), viaMarket: true, message: "", anonymous: false, hidden: false },
      $inc: { resales: 1 },
    }
  );
  // 4. Sotuvchiga 80% (reytingga kirmaydi)
  const share = sellerShare(def.price);
  const fee = def.price - share;
  await awardCoins({
    studentId: sellerId,
    coin: share,
    xp: 0,
    type: "gift_sale",
    affectsTotal: false,
    description: `Sovg'a sotildi: ${title} — ${s.fullName}ga (${def.price} coin, komissiya ${fee})`,
    idempotencyKey: `market:pay:${String(doc._id)}:${listedMs}`,
  });
  await GiftMarketLog.create({ kind: "sale", giftDocId: doc._id, gift: def.id, no: doc.no ?? null, sellerId, buyerId: s.userId, price: def.price, sellerGot: share, fee });
  try {
    await sendSystemDirect([sellerId], `🎉 Sovg'angiz sotildi: ${title}\nXaridor: ${s.fullName}\nNarxi ${def.price} coin — sizga ${share} coin tushdi (20% komissiya: ${fee} coin).`);
  } catch (err) {
    console.error("Market notify error:", err);
  }
  refresh(s.userId, sellerId);
  const me = await User.findById(s.userId).select("spendableBalance").lean();
  return { success: true, data: { balance: me?.spendableBalance ?? 0 } };
}
