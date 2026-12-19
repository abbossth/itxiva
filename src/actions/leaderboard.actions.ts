"use server";

import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { User, IUser } from "@/lib/db/models/user.model";
import { Group } from "@/lib/db/models/group.model";
import { CoinLedger } from "@/lib/db/models/coin-ledger.model";
import { groupShortName } from "@/lib/group-name";
import { topTitles, type UserTitle } from "@/lib/titles";
import { requireAuth } from "@/lib/auth/guards";
import { formatShortName, isFresh } from "@/lib/utils";
import { getAppSettings } from "@/lib/settings";
import { LEGACY_EARNING_TYPES } from "@/lib/gamification/backfill";
import { buildLevels, levelForXp } from "@/lib/gamification/levels";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  fullName?: string; // only for mentor
  groupName: string;
  grade: number;
  totalCoins: number;
  /** Oxirgi 7 kunda reytingga qo'shilgan (yoki olingan) coin */
  weekCoins: number;
  isCurrentUser: boolean;
  /** Daraja (XP bo'yicha) — faqat gamifikatsiya yoqilganda */
  level?: number;
  levelName?: string;
  /** Faqat o'quvchining o'zi uchun: hozirgi (sarflanadigan) balansi — reytingdagi "jami yig'ilgan"dan farqi tushunarli bo'lsin */
  balance?: number;
  /** Faxriy unvon: Millioner / Boy (coin balansi top-3), XP lideri */
  title?: UserTitle;
}

export interface LeaderboardData {
  entries: LeaderboardEntry[];
  currentUserEntry?: LeaderboardEntry | null;
  top3: LeaderboardEntry[];
  totalParticipants: number;
  /** Shu hafta eng ko'p coin yig'ganlar (faqat musbat natijalar), ko'pi bilan 3 ta */
  weekStars: LeaderboardEntry[];
  /** Ro'yxatdagi jami coin */
  totalCoins: number;
  /**
   * Reyting o'lchovi: gamifikatsiya yoqilgan bo'lsa XP, aks holda coin. `totalCoins`/`weekCoins` shu birlikda.
   * "Coin bo'yicha" ko'rinishida (canSwitch + coin) `totalCoins` — hozirgi balans, gamifikatsiya o'chiq bo'lsa — jami yig'ilgan.
   */
  unit: "coin" | "XP";
  /** XP va coin o'rtasida almashtirish mumkinmi (gamifikatsiya yoqilgan bo'lsa) */
  canSwitch: boolean;
}

type BoardBase = {
  groupMap: Map<string, { name: string; grade: number }>;
  students: { _id: mongoose.Types.ObjectId; fullName: string; groupId?: unknown; spendableBalance?: number; totalCoins: number; xp: number }[];
  weekMap: Map<string, number>;
};
const BOARD_TTL_MS = process.env.VITEST ? 0 : 5000;
const boardCache = new Map<string, { at: number; p: Promise<BoardBase> }>();
function boardBase(key: string, load: () => Promise<BoardBase>): Promise<BoardBase> {
  const now = Date.now();
  const c = boardCache.get(key);
  if (c && isFresh(c.at, BOARD_TTL_MS, now)) return c.p;
  const p = load();
  if (boardCache.size > 200) boardCache.clear();
  boardCache.set(key, { at: now, p });
  p.catch(() => boardCache.delete(key));
  return p;
}

async function loadBoardBase(groupFilter: Record<string, unknown>, field: "xp" | "spendableBalance" | "totalCoins", xpMode: boolean, balanceMode: boolean): Promise<BoardBase> {
  const matchingGroups = await Group.find(groupFilter).lean();
  const groupMap = new Map(matchingGroups.map((g) => [g._id.toString(), { name: groupShortName(g), grade: g.grade }]));
  const userQuery: Record<string, unknown> = { role: "student", isHiddenFromLeaderboard: { $ne: true }, groupId: { $in: matchingGroups.map((g) => g._id) } };
  const students = (
    (await User.find(userQuery)
      .select("fullName groupId totalCoins xp spendableBalance")
      .sort({ [field]: -1, createdAt: 1 })
      .lean()) as unknown as IUser[]
  ).map((st) => ({ ...st, totalCoins: st[field] ?? 0, xp: st.xp ?? 0 }));

  // Oxirgi 7 kundagi o'sish: do'kon xaridlari faqat balansni kamaytiradi, shuning uchun boshqa o'lchovlarda hisobga olinmaydi
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weekRows = await CoinLedger.aggregate<{ _id: unknown; sum: number }>([
    { $match: { studentId: { $in: students.map((st) => st._id) }, createdAt: { $gte: weekAgo }, type: { $nin: balanceMode ? ["xp_align"] : ["purchase", "xp_align"] } } },
    {
      $group: {
        _id: "$studentId",
        sum: {
          $sum: xpMode
            ? // Gamifikatsiyadan oldingi yozuvlarda xp yo'q — daromad turlarida coin bilan teng
              { $ifNull: ["$xp", { $cond: [{ $in: ["$type", LEGACY_EARNING_TYPES] }, "$amount", 0] }] }
            : "$amount",
        },
      },
    },
  ]);
  const weekMap = new Map(weekRows.map((r) => [String(r._id), r.sum]));
  return { groupMap, students, weekMap };
}

export async function getLeaderboardAction({
  type = "all",
  groupId,
  grade,
  metric,
}: {
  type?: "all" | "group" | "grade";
  groupId?: string;
  grade?: number;
  /** Reyting o'lchovi: sukutda gamifikatsiya yoqilgan bo'lsa XP; "coin" — hozirgi balansdagi coin bo'yicha */
  metric?: "xp" | "coin";
  period?: "all" | "month" | "week";
}): Promise<LeaderboardData> {
  await connectToDatabase();
  const session = await requireAuth();

  // Find groups according to filter
  const groupFilter: Record<string, unknown> = { isActive: true };
  // Qiymatlar mijozdan keladi: so'rovga faqat tekshirilgan identifikator va son kiradi
  if (type === "group" && typeof groupId === "string" && mongoose.isValidObjectId(groupId)) {
    groupFilter._id = groupId;
  } else if (type === "grade" && Number.isInteger(Number(grade)) && Number(grade) > 0) {
    groupFilter.grade = Number(grade);
  }

  // Gamifikatsiya yoqilgan bo'lsa reyting XP bo'yicha (do'kon xaridi va jarima ta'sir qilmaydi)
  const { gamification } = await getAppSettings();
  const gamificationOn = gamification.enabled;
  const levels = gamificationOn ? buildLevels(gamification.levelThresholds) : null;
  const xpMode = gamificationOn && metric !== "coin";
  // XP reytingi sarflanmaydi, shuning uchun "Coin bo'yicha" ko'rinish balansni ko'rsata oladi.
  // Gamifikatsiya o'chiq bo'lsa coin yagona reyting: u do'kon xaridi bilan tushmasligi kerak
  const balanceMode = gamificationOn && metric === "coin";
  const field = xpMode ? "xp" : balanceMode ? "spendableBalance" : "totalCoins";

  // Umumiy qism (hamma uchun bir xil) — 5 soniya keshlanadi: jonli o'yindan keyin 100 o'quvchi bir vaqtda
  // ochganda hisob 100 marta takrorlanmaydi. Ism qisqartirish va "siz" belgisi har so'rovda alohida.
  const { groupMap, students, weekMap } = await boardBase(JSON.stringify([groupFilter, field, xpMode, balanceMode]), () =>
    loadBoardBase(groupFilter, field, xpMode, balanceMode)
  );

  // Compute ranks with tie handling
  let currentRank = 1;
  const entries: LeaderboardEntry[] = [];
  const titles = await topTitles();

  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const prevCoins = i > 0 ? (students[i - 1]?.totalCoins ?? 0) : 0;
    const currentCoins = student.totalCoins ?? 0;
    if (i > 0 && currentCoins < prevCoins) {
      currentRank = i + 1;
    }

    const grp = student.groupId ? groupMap.get(student.groupId.toString()) : null;
    const isCurrentUser = student._id.toString() === session.userId;

    // Privacy formatting: student sees "Ali V.", mentor sees full name
    const level = levels ? levelForXp(student.xp, levels) : null;
    const displayName =
      session.role === "mentor" || isCurrentUser
        ? student.fullName
        : formatShortName(student.fullName);

    entries.push({
      rank: currentRank,
      userId: student._id.toString(),
      displayName,
      fullName: session.role === "mentor" ? student.fullName : undefined,
      groupName: grp ? grp.name : "—",
      grade: grp ? grp.grade : 0,
      totalCoins: student.totalCoins || 0,
      weekCoins: weekMap.get(student._id.toString()) ?? 0,
      isCurrentUser,
      ...(level ? { level: level.level, levelName: level.name } : {}),
      ...(isCurrentUser ? { balance: student.spendableBalance ?? 0 } : {}),
      ...(titles.has(student._id.toString()) ? { title: titles.get(student._id.toString()) } : {}),
    });
  }

  const currentUserEntry = entries.find((e) => e.isCurrentUser) || null;
  const top3 = entries.slice(0, 3);

  return {
    entries,
    currentUserEntry,
    top3,
    totalParticipants: entries.length,
    weekStars: entries
      .filter((e) => e.weekCoins > 0)
      .sort((a, b) => b.weekCoins - a.weekCoins)
      .slice(0, 3),
    totalCoins: entries.reduce((sum, e) => sum + e.totalCoins, 0),
    unit: xpMode ? "XP" : "coin",
    canSwitch: gamificationOn,
  };
}
