import mongoose from "mongoose";
import { LiveGame } from "@/lib/db/models/live-game.model";
import { LiveGamePlayer, type ILivePrize } from "@/lib/db/models/live-game-player.model";
import { User } from "@/lib/db/models/user.model";
import { awardCoins } from "@/lib/gamification/award";
import { MAX_POWER, pickGiftItem } from "@/lib/character/catalog";
import { grantCharacterGift } from "@/lib/character/grant";
import { BOX_GIFT_CHANCE, GIFT_FALLBACK_COINS, SUPER_WHEEL, openBox, spinSuperWheel } from "./minigames";

// Omad g'ildiragi sovg'alari (Super priz qutisi, Super baraban). Natija bir marta tanlanadi va DARHOL beriladi —
// o'quvchi yakun ekranida qutini ochmasa (chiqib ketsa, ekran yopilsa) ham sovg'a yo'qolmaydi. Ochish animatsiyasi
// esa saqlanadi: server o'zi bergan sovg'a (`autoAt`) o'quvchi ko'rmaguncha (`seenAt`) «ochilmagan» quti bo'lib turadi.

type Id = string | mongoose.Types.ObjectId;

/** O'quvchi ekranida quti ochilganmi (ko'rganmi) */
export function prizeSeen(p: Pick<ILivePrize, "openedAt" | "autoAt" | "seenAt">): boolean {
  return Boolean(p.openedAt) && (!p.autoAt || Boolean(p.seenAt));
}

/**
 * Sovg'a natijasini tanlaydi (tanlanmagan bo'lsa) va beradi. Takror chaqirilsa ham bir marta: natija atomik yoziladi,
 * coin kaliti takrorlanmaydi, buyum/kuch qayta qo'shilmaydi. `auto` — o'quvchi ochmasdan, server o'zi berdi.
 */
export async function grantLivePrize(playerId: Id, studentId: Id, gameId: Id, round: number, opts: { auto: boolean }): Promise<ILivePrize | null> {
  const player = await LiveGamePlayer.findById(playerId).select("prizes").lean();
  const prize = player?.prizes?.find((p) => p.round === round);
  if (!player || !prize) return null;

  if (!prize.openedAt) {
    const u = await User.findById(studentId).select("character").lean();
    const owned = u?.character?.owned ?? [];
    const power = u?.character?.power ?? 0;
    let segment = -1;
    let coins = 0;
    let gift: string | null = null;
    const giveItem = () => {
      const it = pickGiftItem(owned);
      if (it) gift = `${it.slot}:${it.id}`;
      else coins = GIFT_FALLBACK_COINS;
    };
    if (prize.kind === "superWheel") {
      segment = spinSuperWheel();
      const seg = SUPER_WHEEL[segment];
      coins = seg.coins;
      if (seg.gift === "item") giveItem();
      else if (seg.gift === "power") {
        if (power < MAX_POWER) gift = `power:${power + 1}`;
        else coins = GIFT_FALLBACK_COINS;
      }
    } else if (Math.random() < BOX_GIFT_CHANCE) giveItem();
    else coins = openBox();
    const now = new Date();
    await LiveGamePlayer.updateOne(
      { _id: player._id, prizes: { $elemMatch: { round, openedAt: null } } },
      {
        $set: {
          "prizes.$.coins": coins,
          "prizes.$.segment": segment,
          "prizes.$.gift": gift,
          "prizes.$.openedAt": now,
          ...(opts.auto ? { "prizes.$.autoAt": now } : { "prizes.$.seenAt": now }),
        },
      }
    );
  }
  // Parallel so'rovda boshqasi oldinroq tanlagan bo'lishi mumkin — saqlangan natija beriladi
  const saved = (await LiveGamePlayer.findById(player._id).select("prizes").lean())?.prizes?.find((p) => p.round === round);
  if (!saved?.openedAt) return null;

  const reason = saved.kind === "box" ? "Jonli o'yinda Super priz qutisi" : "Jonli o'yinda Super baraban";
  if (saved.gift) await grantCharacterGift(studentId, saved.gift);
  if (saved.coins > 0) {
    await awardCoins({
      studentId,
      coin: saved.coins,
      xp: 0,
      type: "bonus",
      description: `${reason}: +${saved.coins} coin`,
      referenceId: new mongoose.Types.ObjectId(String(gameId)),
      idempotencyKey: `live-prize:${gameId}:${studentId}:${round}`,
      notifyReason: reason,
    });
  }
  // O'quvchi o'zi ochdi: server avval bergan bo'lsa ham — endi «ko'rildi»
  if (!opts.auto && saved.autoAt && !saved.seenAt) {
    await LiveGamePlayer.updateOne({ _id: player._id, "prizes.round": round }, { $set: { "prizes.$.seenAt": new Date() } });
  }
  return saved;
}

/** O'yin yakunlanganda: ochilmagan barcha sovg'alar beriladi. Natija: nechta sovg'a */
export async function settleGamePrizes(gameId: Id): Promise<number> {
  const players = await LiveGamePlayer.find({ gameId, prizes: { $elemMatch: { openedAt: null } } }).select("studentId prizes").lean();
  let n = 0;
  for (const p of players) {
    for (const pr of p.prizes ?? []) {
      if (pr.openedAt) continue;
      const r = await grantLivePrize(p._id, p.studentId, gameId, pr.round, { auto: true }).catch((error) => {
        console.error("Live prize settle error:", error);
        return null;
      });
      if (r) n++;
    }
  }
  return n;
}

/**
 * O'quvchining oldin berilmay qolgan sovg'alari (bu tuzatishdan oldingi yakunlangan o'yinlar): kuniga bir marta,
 * kirishda. Faqat yakunlangan o'yinlar — davom etayotgan o'yindagi sovg'a o'yin tugaganda beriladi.
 */
export async function settleStudentLivePrizes(studentId: Id): Promise<{ count: number; coins: number }> {
  const rows = await LiveGamePlayer.find({ studentId, prizes: { $elemMatch: { openedAt: null } } }).select("gameId").lean();
  if (rows.length === 0) return { count: 0, coins: 0 };
  const finished = await LiveGame.find({ _id: { $in: rows.map((r) => r.gameId) }, status: "finished" }).select("_id").lean();
  const done = new Set(finished.map((g) => String(g._id)));
  let count = 0;
  let coins = 0;
  for (const r of rows) {
    if (!done.has(String(r.gameId))) continue;
    const full = await LiveGamePlayer.findById(r._id).select("studentId prizes").lean();
    for (const pr of full?.prizes ?? []) {
      if (pr.openedAt) continue;
      const g = await grantLivePrize(r._id, studentId, r.gameId, pr.round, { auto: true }).catch(() => null);
      if (g) {
        count++;
        coins += g.coins;
      }
    }
  }
  return { count, coins };
}
