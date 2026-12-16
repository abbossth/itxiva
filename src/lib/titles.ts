import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user.model";

// Faxriy unvonlar: coin balansi bo'yicha top-3 («Millioner» — 1-o'rin, «Boy» — 2–3-o'rin) va eng ko'p XP («XP lideri»).
// Reytingdan yashirilganlar va ustozlar hisobga olinmaydi. Natija bir daqiqa keshda turadi.

export interface UserTitle {
  /** Coin balansi bo'yicha o'rni (1–3) */
  coin?: 1 | 2 | 3;
  /** Eng ko'p XP */
  xp?: true;
}

const TTL_MS = 60_000;
let cache: { at: number; map: Map<string, UserTitle> } | null = null;

export function forgetTitles() {
  cache = null;
}

export async function topTitles(now = Date.now()): Promise<Map<string, UserTitle>> {
  if (cache && now - cache.at < TTL_MS) return cache.map;
  await connectToDatabase();
  const base = { role: "student" as const, isHiddenFromLeaderboard: { $ne: true } };
  const [rich, xp] = await Promise.all([
    User.find({ ...base, spendableBalance: { $gt: 0 } }).sort({ spendableBalance: -1, _id: 1 }).limit(3).select("_id").lean(),
    User.find({ ...base, xp: { $gt: 0 } }).sort({ xp: -1, _id: 1 }).limit(1).select("_id").lean(),
  ]);
  const map = new Map<string, UserTitle>();
  rich.forEach((u, i) => map.set(String(u._id), { coin: (i + 1) as 1 | 2 | 3 }));
  for (const u of xp) map.set(String(u._id), { ...map.get(String(u._id)), xp: true });
  cache = { at: now, map };
  return map;
}

export async function titleOf(userId: string | mongoose.Types.ObjectId): Promise<UserTitle | null> {
  return (await topTitles()).get(String(userId)) ?? null;
}

/** Bir nechta odam uchun: id → unvon (unvoni yo'qlar kirmaydi) */
export async function titlesFor(ids: (string | mongoose.Types.ObjectId)[]): Promise<Record<string, UserTitle>> {
  const all = await topTitles();
  const out: Record<string, UserTitle> = {};
  for (const id of ids) {
    const t = all.get(String(id));
    if (t) out[String(id)] = t;
  }
  return out;
}
