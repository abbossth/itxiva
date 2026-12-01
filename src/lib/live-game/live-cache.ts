import mongoose from "mongoose";
import { LiveGame, type ILiveGame } from "@/lib/db/models/live-game.model";
import { LiveGamePlayer, type ILiveGamePlayer } from "@/lib/db/models/live-game-player.model";
import { Group } from "@/lib/db/models/group.model";
import { isFresh } from "@/lib/utils";

// Jonli o'yinning umumiy holati (o'yin + barcha o'yinchilar) har server nusxasida qisqa muddat saqlanadi.
// 100 o'quvchi har 1,5 soniyada holat so'raganda bazaga ~200 ta so'rov/s o'rniga o'yin uchun ~2,5 ta so'rov/s ketadi
// (Atlas M0 ~100 op/s bilan cheklangan). Bir vaqtda kelgan so'rovlar bitta yuklashni kutadi.
// O'quvchining O'Z yozuvi (javob berdimi, ochkosi) har so'rovda alohida, yangi o'qiladi — kechikish faqat boshqalarda.

type LeanGame = ILiveGame & { _id: mongoose.Types.ObjectId; createdAt?: Date };
type LeanPlayer = ILiveGamePlayer & { _id: mongoose.Types.ObjectId; createdAt?: Date };

export interface LiveSnapshot {
  game: LeanGame;
  players: LeanPlayer[];
  groupName: string;
}

const TTL_MS = process.env.VITEST ? 0 : 400;
const GROUP_TTL_MS = 60_000;

const snaps = new Map<string, { at: number; p: Promise<LiveSnapshot | null> }>();
const groupNames = new Map<string, { at: number; name: string }>();

async function groupName(id: string): Promise<string> {
  const c = groupNames.get(id);
  if (c && isFresh(c.at, GROUP_TTL_MS, Date.now())) return c.name;
  const g = await Group.findById(id).select("name").lean();
  const name = g?.name ?? "";
  if (groupNames.size > 500) groupNames.clear();
  groupNames.set(id, { at: Date.now(), name });
  return name;
}

// ---- O'lchovlar (ustoz diagnostikasi uchun): yuklash vaqti va o'yinchilar soni ----
export interface SnapStat {
  gameId: string;
  ms: number;
  players: number;
  at: number;
}
const stats: SnapStat[] = [];
export const snapshotStats = () => stats.slice();
const sizes = new Map<string, number>();

// Savollar o'yin yaratilganda yoziladi va o'zgarmaydi: ular (ayniqsa "barcha sinflar" o'yinida har sinf savollari)
// har 0,5–1 s da bazadan qayta tortilmaydi — faqat birinchi marta, keyin xotiradan qo'shiladi
type Statics = Pick<LeanGame, "questions" | "gradeQuestions">;
const STATIC_TTL_MS = process.env.VITEST ? 0 : 10 * 60_000;
const statics = new Map<string, { at: number; v: Statics }>();

async function loadGame(gameId: string): Promise<LeanGame | null> {
  const c = statics.get(gameId);
  if (c && isFresh(c.at, STATIC_TTL_MS, Date.now())) {
    const g = await LiveGame.findById(gameId).select("-questions -gradeQuestions").lean<LeanGame>();
    return g ? ({ ...g, questions: c.v.questions, gradeQuestions: c.v.gradeQuestions } as LeanGame) : null;
  }
  const g = await LiveGame.findById(gameId).lean<LeanGame>();
  if (g && STATIC_TTL_MS) {
    if (statics.size > 300) statics.clear();
    statics.set(gameId, { at: Date.now(), v: { questions: g.questions, gradeQuestions: g.gradeQuestions } });
  }
  return g;
}

async function load(gameId: string): Promise<LiveSnapshot | null> {
  const t0 = Date.now();
  const [game, players] = await Promise.all([
    loadGame(gameId),
    // Holat ekranlariga kerak bo'lmagan og'ir maydonlar (HTTP jangidagi o'q ro'yxatlari) yuklanmaydi
    LiveGamePlayer.find({ gameId }).select("-arena.shots -arena.used").lean<LeanPlayer[]>(),
  ]);
  stats.push({ gameId, ms: Date.now() - t0, players: players.length, at: Date.now() });
  if (stats.length > 300) stats.splice(0, stats.length - 300);
  sizes.set(gameId, players.length);
  if (!game) return null;
  return { game, players, groupName: await groupName(game.groupId.toString()) };
}

/**
 * Kesh muddati o'yinchilar soniga qarab: katta (butun sinf / barcha sinflar) o'yinda bazadan har 400 ms da yuzlab
 * yozuv tortilsa, bepul Atlas va server sekinlashib, hamma ekran qotardi. 100 o'yinchida ~1 s, 150+ da 1,3 s.
 */
const ttlFor = (gameId: string) => {
  if (!TTL_MS) return 0;
  const n = sizes.get(gameId) ?? 0;
  return Math.min(1300, TTL_MS + Math.max(0, n - 20) * 7);
};

/** O'yin va o'yinchilar (≤0,4–1,3 s eski bo'lishi mumkin) */
export function liveSnapshot(gameId: string): Promise<LiveSnapshot | null> {
  const now = Date.now();
  const c = snaps.get(gameId);
  if (c && isFresh(c.at, ttlFor(gameId), now)) return c.p;
  const p = load(gameId).catch((err) => {
    snaps.delete(gameId);
    throw err;
  });
  if (snaps.size > 200) {
    for (const [k, v] of snaps) if (now - v.at > 5000) snaps.delete(k);
  }
  snaps.set(gameId, { at: now, p });
  return p;
}

/** Shu server nusxasidagi keshni darhol eskirgan deb belgilash (o'yin holatini o'zgartirgandan keyin) */
export function invalidateLiveSnapshot(gameId: string) {
  snaps.delete(String(gameId));
}
